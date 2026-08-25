import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { AssignTaskDto, UpdateStatusDto, UpdateTaskDto } from './dto/update-task.dto';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles, Role } from '@/common/decorators/roles.decorator';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser('sub') userId: string) {
    return this.tasks.create(dto, userId);
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('createdBy') createdBy?: string,
    @Query('skill') skill?: string,
  ) {
    return this.tasks.findAll({ status, category, priority, assignedTo, createdBy, skill } as any);
  }

  @Get('stats')
  stats() {
    return this.tasks.stats();
  }

  @Get('queue')
  @Roles('admin', 'moderator')
  queue(@CurrentUser('sub') userId: string, @CurrentUser('role') role: string) {
    // Moderators see their own queue, admins see everything
    if (role === 'admin') return this.tasks.findAll({ status: undefined });
    return this.tasks.findAll({ assignedTo: userId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tasks.findById(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tasks.update(id, dto, userId, role);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.tasks.updateStatus(id, dto, userId);
  }

  @Post(':id/assign')
  @Roles('admin')
  assign(
    @Param('id') id: string,
    @Body() dto: AssignTaskDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tasks.assignManually(id, dto.userId, userId, role);
  }

  @Post(':id/recategorize')
  @Roles('admin')
  recategorize(@Param('id') id: string) {
    return this.tasks.recategorize(id);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tasks.remove(id, userId, role);
  }
}
