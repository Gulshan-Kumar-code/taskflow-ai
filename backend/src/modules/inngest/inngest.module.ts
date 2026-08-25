import { Module, Global } from '@nestjs/common';
import { InngestService } from './inngest.service';
import { InngestController } from './inngest.controller';
import { TasksModule } from '../tasks/tasks.module';

@Global()
@Module({
  imports: [TasksModule],
  providers: [InngestService],
  controllers: [InngestController],
  exports: [InngestService],
})
export class InngestModule {}
