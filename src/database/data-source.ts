import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Conversation } from '../conversations/entities/conversation.entity.js';
import { ConversationMember } from '../conversations/entities/conversation-member.entity.js';
import { Message } from '../messages/entities/message.entity.js';
import { MessageAttachment } from '../attachments/entities/message-attachment.entity.js';
import { MessageStatus } from '../message-status/entities/message-status.entity.js';

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'telecommunication_db',
  entities: [User, Conversation, ConversationMember, Message, MessageAttachment, MessageStatus],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
});

export default AppDataSource;
