import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Conversation } from '../../conversations/entities/conversation.entity.js';
import { ConversationMember } from '../../conversations/entities/conversation-member.entity.js';
import { Message } from '../../messages/entities/message.entity.js';
import { MessageStatus } from '../../message-status/entities/message-status.entity.js';
import type { Relation } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid', { name: 'user_id' }) userId!: string;
  @Index('uq_users_username', { unique: true })
  @Column({ length: 50 }) username!: string;
  @Column({ name: 'firstname', length: 100 }) firstname!: string;
  @Column({ name: 'lastname', length: 100 }) lastname!: string;
  @Index('uq_users_email', { unique: true })
  @Column({ length: 255 }) email!: string;
  @Column({ select: false, length: 255 }) password!: string;
  @Column({ name: 'profile_picture', type: 'varchar', length: 500, nullable: true }) profilePicture!: string | null;
  @Column({ name: 'account_status', type: 'enum', enum: ['active', 'blocked', 'inactive'], default: 'active' }) accountStatus!: 'active' | 'blocked' | 'inactive';
  @Column({ name: 'last_seen', type: 'datetime', nullable: true }) lastSeen!: Date | null;
  @CreateDateColumn({ name: 'created_at', type: 'datetime' }) createdAt!: Date;
  @OneToMany(() => Conversation, (conversation) => conversation.creator) createdConversations!: Relation<Conversation[]>;
  @OneToMany(() => ConversationMember, (member) => member.user) memberships!: Relation<ConversationMember[]>;
  @OneToMany(() => Message, (message) => message.sender) sentMessages!: Relation<Message[]>;
  @OneToMany(() => MessageStatus, (status) => status.user) messageStatuses!: Relation<MessageStatus[]>;
}
