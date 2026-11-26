import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Conversation } from '../../conversations/entities/conversation.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { MessageAttachment } from '../../attachments/entities/message-attachment.entity.js';
import { MessageStatus } from '../../message-status/entities/message-status.entity.js';
import type { Relation } from 'typeorm';

@Entity('messages')
@Index('ix_messages_conversation_sent', ['conversationId', 'sentAt'])
export class Message {
  @PrimaryGeneratedColumn({ name: 'message_id', type: 'int', unsigned: true }) messageId!: number;
  @Column({ name: 'conversation_id', type: 'int', unsigned: true }) conversationId!: number;
  @Column({ name: 'sender_id', type: 'char', length: 36 }) senderId!: string;
  @ManyToOne(() => Conversation, (conversation) => conversation.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id', referencedColumnName: 'conversationId' }) conversation!: Relation<Conversation>;
  @ManyToOne(() => User, (user) => user.sentMessages, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'sender_id', referencedColumnName: 'userId' }) sender!: Relation<User>;
  @Column({ name: 'message_content', type: 'text' }) messageContent!: string;
  @Column({ name: 'message_type', type: 'enum', enum: ['text', 'image', 'file'], default: 'text' }) messageType!: 'text' | 'image' | 'file';
  @CreateDateColumn({ name: 'sent_at', type: 'datetime' }) sentAt!: Date;
  @UpdateDateColumn({ name: 'edited_at', type: 'datetime', nullable: true }) editedAt!: Date | null;
  @Column({ name: 'is_deleted', type: 'boolean', default: false }) isDeleted!: boolean;
  @OneToMany(() => MessageAttachment, (attachment) => attachment.message) attachments!: Relation<MessageAttachment[]>;
  @OneToMany(() => MessageStatus, (status) => status.message) statuses!: Relation<MessageStatus[]>;
}
