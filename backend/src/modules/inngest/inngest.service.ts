import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Inngest } from 'inngest';
import { serve } from 'inngest/express';
import { TasksService } from '../tasks/tasks.service';
import { buildAssignTaskFunction, buildEscalateUnattendedFunction } from './functions/assign-task.function';

@Injectable()
export class InngestService implements OnModuleInit {
  private readonly logger = new Logger(InngestService.name);
  readonly inngest: Inngest;

  constructor(
    private readonly config: ConfigService,
    private readonly tasks: TasksService,
  ) {
    this.inngest = new Inngest({
      id: 'taskflow-app',
      eventKey: this.config.get<string>('INNGEST_EVENT_KEY') || 'local-dev',
    });
  }

  onModuleInit() {
    const functions = [
      buildAssignTaskFunction(this.inngest, this.tasks),
      buildEscalateUnattendedFunction(this.inngest),
    ];
    this.logger.log(`Inngest ready with ${functions.length} functions`);
  }

  /**
   * Returns the Inngest serve handler for mounting on the Express app.
   * Mounted at POST /api/inngest.
   */
  getHandler() {
    return serve({
      client: this.inngest,
      functions: [
        buildAssignTaskFunction(this.inngest, this.tasks),
        buildEscalateUnattendedFunction(this.inngest),
      ],
    });
  }
}
