import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { Task, TaskDocument, TaskStatus } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto, UpdateStatusDto } from './dto/update-task.dto';
import { AiService } from '../ai/ai.service';
import { MatchingService } from '../matching/matching.service';
import { UsersService } from '../users/users.service';
import { EmailService } from './email.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { Inngest } from 'inngest';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);
  private readonly inngest: Inngest;

  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
    private readonly ai: AiService,
    private readonly matching: MatchingService,
    private readonly users: UsersService,
    private readonly email: EmailService,
    private readonly notifications: NotificationsGateway,
    config: ConfigService,
  ) {
    this.inngest = new Inngest({
      id: 'taskflow-app',
      eventKey: config.get<string>('INNGEST_EVENT_KEY') || 'local-dev',
    });
  }

  /**
   * Main entry: create a task → kick off async AI + assignment workflow.
   */
  async create(dto: CreateTaskDto, createdBy: string) {
    const userObjectId = new Types.ObjectId(createdBy);

    // Allow user-provided category/priority (for the "smart form" feature),
    // otherwise leave blank and let the workflow fill them in.
    const task = await this.taskModel.create({
      title: dto.title,
      description: dto.description,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      category: dto.category ?? 'other',
      priority: dto.priority ?? 'medium',
      createdBy: userObjectId,
      status: 'pending',
      history: [{ status: 'pending' as TaskStatus, at: new Date(), by: userObjectId, note: 'Task created' }],
    });

    this.notifications.emitTaskCreated(task);
    this.notifications.broadcastFeed('task.created', { taskId: task._id, title: task.title });

    // Fire-and-forget workflow trigger — Inngest will retry, or run inline if not configured
    try {
      await this.inngest.send({
        name: 'task/created',
        data: { taskId: task._id.toString() },
      });
      this.logger.log(`Inngest event sent for task ${task._id}`);
    } catch (err) {
      this.logger.warn(`Inngest not available, running inline: ${(err as Error).message}`);
      // Inline fallback so the system still works without Inngest
      setImmediate(() => this.routeTask(task._id.toString()).catch((e) => this.logger.error(e)));
    }

    return task;
  }

  /**
   * Inline fallback for the AI + match + assign pipeline.
   * This is the same logic Inngest runs as a workflow step.
   */
  async routeTask(taskId: string) {
    const task = await this.taskModel.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');

    // Step 1: AI categorization
    let aiResult;
    try {
      aiResult = await this.ai.categorize(task.title, task.description);
    } catch (err) {
      this.logger.error(`AI failed for ${taskId}: ${(err as Error).message}`);
      return;
    }

    task.category = aiResult.category;
    task.priority = aiResult.priority;
    task.suggestedSkills = aiResult.suggestedSkills;
    task.aiNotes = aiResult.aiNotes;
    task.aiConfidenceScore = aiResult.confidenceScore;
    task.status = 'categorized';
    task.history.push({
      status: 'categorized',
      at: new Date(),
      by: null,
      note: `AI confidence: ${(aiResult.confidenceScore * 100).toFixed(0)}%`,
    });
    await task.save();

    this.notifications.emitTaskStatusChanged(task);
    this.notifications.broadcastFeed('task.categorized', { taskId, category: task.category });

    // Step 2: find best moderator
    const best = await this.matching.pickBestMatch(task.suggestedSkills, task.category);

    if (best) {
      // Auto-assign
      task.assignedTo = best.user._id;
      task.matchScore = best.score;
      task.matchReason = best.reason;
      task.status = 'assigned';
      task.assignedAt = new Date();
      task.history.push({
        status: 'assigned',
        at: new Date(),
        by: null,
        note: `Auto-assigned to ${best.user.name} (${best.score}% match)`,
      });
      await task.save();

      // Increment their load
      await this.users.incrementTaskLoad(best.user._id.toString());

      // Notify
      this.notifications.emitTaskAssigned(task, best.user._id.toString());
      this.notifications.broadcastFeed('task.assigned', {
        taskId,
        assignee: best.user.name,
        score: best.score,
      });

      // Email (non-blocking)
      this.email.sendTaskAssignment(task, best.user).catch((e) => this.logger.error(e));
    } else {
      // Escalate to admin
      task.status = 'escalated';
      task.history.push({
        status: 'escalated',
        at: new Date(),
        by: null,
        note: 'No moderator met the match threshold',
      });
      await task.save();

      this.notifications.emitTaskEscalated(task);
      this.notifications.broadcastFeed('task.escalated', { taskId });

      // Find any admin and email them
      const admins = await this.users.findAll({ role: 'admin', isActive: true });
      for (const admin of admins) {
        this.email.sendEscalation(task, admin.email).catch((e) => this.logger.error(e));
      }
    }

    return task;
  }

  // ---- Standard CRUD ----
  async findAll(filter: {
    status?: TaskStatus;
    category?: string;
    priority?: string;
    assignedTo?: string;
    createdBy?: string;
    skill?: string;
  } = {}) {
    const query: any = {};
    if (filter.status) query.status = filter.status;
    if (filter.category) query.category = filter.category;
    if (filter.priority) query.priority = filter.priority;
    if (filter.assignedTo) query.assignedTo = new Types.ObjectId(filter.assignedTo);
    if (filter.createdBy) query.createdBy = new Types.ObjectId(filter.createdBy);
    if (filter.skill) query.suggestedSkills = filter.skill;
    return this.taskModel.find(query).sort({ createdAt: -1 }).populate('assignedTo', 'name email skills').populate('createdBy', 'name email').exec();
  }

  async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid id');
    const task = await this.taskModel
      .findById(id)
      .populate('assignedTo', 'name email skills taskLoad')
      .populate('createdBy', 'name email');
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, currentUserId: string, role: string) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    if (role !== 'admin' && task.createdBy.toString() !== currentUserId) {
      throw new ForbiddenException('Only the creator or an admin can edit this task');
    }
    if (dto.title) task.title = dto.title;
    if (dto.description) task.description = dto.description;
    if (dto.category) task.category = dto.category;
    if (dto.priority) task.priority = dto.priority;
    if (dto.suggestedSkills) task.suggestedSkills = dto.suggestedSkills;
    if (dto.dueDate) task.dueDate = new Date(dto.dueDate);
    return task.save();
  }

  async updateStatus(id: string, dto: UpdateStatusDto, currentUserId: string) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');

    const oldStatus = task.status;
    task.status = dto.status;
    task.history.push({
      status: dto.status,
      at: new Date(),
      by: new Types.ObjectId(currentUserId),
      note: dto.note,
    });

    if (dto.status === 'completed') {
      task.completedAt = new Date();
      if (task.assignedTo) {
        await this.users.decrementTaskLoad(task.assignedTo.toString());
      }
    }
    if (dto.status === 'in-progress' && oldStatus === 'assigned') {
      // no-op
    }

    await task.save();
    this.notifications.emitTaskStatusChanged(task);
    this.notifications.broadcastFeed('task.status', {
      taskId: id,
      from: oldStatus,
      to: dto.status,
    });
    return task;
  }

  /**
   * Manual override: assign a specific user to a task.
   */
  async assignManually(id: string, userId: string, currentUserId: string, role: string) {
    if (role !== 'admin') {
      throw new ForbiddenException('Only admins can manually assign');
    }
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    const user = await this.users.findById(userId);

    if (task.assignedTo) {
      await this.users.decrementTaskLoad(task.assignedTo.toString());
    }
    task.assignedTo = user._id;
    task.status = 'assigned';
    task.assignedAt = new Date();
    task.history.push({
      status: 'assigned',
      at: new Date(),
      by: new Types.ObjectId(currentUserId),
      note: `Manually assigned to ${user.name}`,
    });
    await task.save();
    await this.users.incrementTaskLoad(user._id.toString());

    this.notifications.emitTaskAssigned(task, user._id.toString());
    this.email.sendTaskAssignment(task, user).catch((e) => this.logger.error(e));
    return task;
  }

  /**
   * Re-run the AI categorization (for example, after a manual edit).
   */
  async recategorize(id: string) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    return this.routeTask(id);
  }

  async remove(id: string, currentUserId: string, role: string) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    if (role !== 'admin' && task.createdBy.toString() !== currentUserId) {
      throw new ForbiddenException('Only the creator or an admin can delete this task');
    }
    if (task.assignedTo) {
      await this.users.decrementTaskLoad(task.assignedTo.toString());
    }
    await task.deleteOne();
    return { success: true };
  }

  async stats() {
    const [total, byStatus, byPriority, open, completed] = await Promise.all([
      this.taskModel.countDocuments(),
      this.taskModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.taskModel.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      this.taskModel.countDocuments({ status: { $nin: ['completed'] } }),
      this.taskModel.countDocuments({ status: 'completed' }),
    ]);
    return {
      total,
      open,
      completed,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      byPriority: Object.fromEntries(byPriority.map((p) => [p._id, p.count])),
    };
  }
}
