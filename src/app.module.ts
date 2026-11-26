import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { User } from './users/entities/user.entity.js';
import { Conversation } from './conversations/entities/conversation.entity.js';
import { ConversationMember } from './conversations/entities/conversation-member.entity.js';
import { Message } from './messages/entities/message.entity.js';
import { MessageAttachment } from './attachments/entities/message-attachment.entity.js';
import { MessageStatus } from './message-status/entities/message-status.entity.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { MessagesModule } from './messages/messages.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (env) => {
        if (!env.DB_HOST || !env.DB_USERNAME) throw new Error('DB_HOST and DB_USERNAME must be configured');
        if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) throw new Error('JWT_SECRET must be at least 32 bytes');
        const port = Number(env.DB_PORT ?? 3306);
        if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT must be a valid TCP port');
        return { ...env, DB_PORT: port, DB_DATABASE: env.DB_DATABASE ?? 'telecommunication_db' };
      },
    }),
    AuthModule,
    UsersModule,
    ConversationsModule,
    MessagesModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql' as const,
        host: config.getOrThrow<string>('DB_HOST'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_DATABASE', 'telecommunication_db'),
        entities: [User, Conversation, ConversationMember, Message, MessageAttachment, MessageStatus],
        synchronize: false,
        migrations: ['dist/database/migrations/*.js'],
        migrationsRun: false,
      }),
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'teleconnect',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
