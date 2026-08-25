import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cors from 'cors';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

import { ensureMongoRunning } from './memory-db';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  await ensureMongoRunning();
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT') || 4000;
  const clientUrl = config.get<string>('CLIENT_URL') || 'http://localhost:3000';

  // Security & CORS
  app.use(helmet());
  app.use(
    cors({
      origin: [clientUrl, 'http://localhost:3000'],
      credentials: true,
    }),
  );

  // Global validation + transformation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global error filter + logging
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // API prefix
  app.setGlobalPrefix('api/v1', { exclude: ['api/inngest'] });

  // Swagger docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('TaskFlow AI API')
    .setDescription('Smart task routing with AI-powered categorization and assignment')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Register, login, refresh')
    .addTag('tasks', 'Task CRUD + assignment')
    .addTag('users', 'User management')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  // Graceful shutdown
  app.enableShutdownHooks();

  await app.listen(port);
  logger.log(`🚀 TaskFlow API running on http://localhost:${port}`);
  logger.log(`📚 Swagger docs at    http://localhost:${port}/api/docs`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to bootstrap:', err);
  process.exit(1);
});
