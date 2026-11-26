import { Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { ConversationMember } from './conversation-member.entity.js';
import { Message } from '../../messages/entities/message.entity.js';
import type { Relation } from 'typeorm';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn({ name: 'conversation_id', type: 'int', unsigned: true }) conversationId!: number;
  @Index('ix_conversations_type')
  @Column({ name: 'conversation_type', type: 'enum', enum: ['private', 'group'] }) conversationType!: 'private' | 'group';
  @Column({ name: 'conversation_name', type: 'varchar', length: 150, nullable: true }) conversationName!: string | null;
  @Column({ name: 'created_by', type: 'char', length: 36 }) createdBy!: string;
  @ManyToOne(() => User, (user) => user.createdConversations, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by', referencedColumnName: 'userId' }) creator!: Relation<User>;
  @CreateDateColumn({ name: 'created_at', type: 'datetime' }) createdAt!: Date;
  @OneToMany(() => ConversationMember, (member) => member.conversation) members!: Relation<ConversationMember[]>;
  @OneToMany(() => Message, (message) => message.conversation) messages!: Relation<Message[]>;
}
