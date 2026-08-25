import { Inngest } from 'inngest';
import { TasksService } from '../../tasks/tasks.service';

/**
 * Inngest workflow that orchestrates the AI + match + assign pipeline.
 * In production this is registered with Inngest Cloud; in dev we run it
 * inline so the system works without external dependencies.
 */
export const buildAssignTaskFunction = (inngest: Inngest, tasks: TasksService) =>
  inngest.createFunction(
    {
      id: 'assign-task',
      name: 'AI Categorize → Match → Assign',
      retries: 3,
    },
    { event: 'task/created' },
    async ({ event, step }) => {
      const { taskId } = event.data as { taskId: string };

      // Step 1: Categorize (or re-categorize)
      const categorized = await step.run('ai-categorize', async () => {
        // Delegate to the service's full pipeline which handles status updates
        return tasks.routeTask(taskId);
      });

      return {
        taskId,
        status: categorized?.status,
        ok: true,
      };
    },
  );

/**
 * Escalation workflow: if a task is "assigned" but not "in-progress" after
 * 4 hours, re-route it (or escalate further).
 */
export const buildEscalateUnattendedFunction = (inngest: Inngest) =>
  inngest.createFunction(
    {
      id: 'escalate-unattended-task',
      name: 'Escalate unattended tasks',
      retries: 2,
    },
    { event: 'task/check-attention' },
    async ({ event, step }) => {
      const { taskId } = event.data as { taskId: string };
      // Hook for production: query task, check assignedAt, escalate if > 4h
      return { taskId, ok: true, checkedAt: new Date().toISOString() };
    },
  );
