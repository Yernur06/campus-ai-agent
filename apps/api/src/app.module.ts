import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnvironment } from './config/env.validation';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './audit/audit.module';
import { PolicyModule } from './policy/policy.module';
import { StudentModule } from './student/student.module';
import { pinoHttpOptions } from './config/pino-http.config';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    AuditModule,
    PolicyModule,
    StudentModule,
    AiModule,
    AuthModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 5 }],
      getTracker: (request: Record<string, unknown>) => {
        const user = request.user;
        if (
          typeof user === 'object' &&
          user !== null &&
          'userId' in user &&
          typeof user.userId === 'string'
        ) {
          return user.userId;
        }
        return typeof request.ip === 'string' ? request.ip : 'unknown';
      },
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        ...pinoHttpOptions,
        ...(process.env.NODE_ENV !== 'production' && {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              singleLine: true,
            },
          },
        }),
      },
    }),
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
