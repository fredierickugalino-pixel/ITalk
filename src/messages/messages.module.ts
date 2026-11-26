import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from './entities/message.entity.js';
import { ConversationMember } from '../conversations/entities/conversation-member.entity.js';
import { MessageStatus } from '../message-status/entities/message-status.entity.js';
import { User } from '../users/entities/user.entity.js';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';
import { MessagesGateway } from './messages.gateway.js';

@Module({
  imports: [TypeOrmModule.forFeature([Message, ConversationMember, MessageStatus, User]), JwtModule.registerAsync({ imports: [ConfigModule], inject: [ConfigService], useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('JWT_SECRET') }) })],
  controllers: [MessagesController], providers: [MessagesService, MessagesGateway], exports: [MessagesService],
})
export class MessagesModule {}
