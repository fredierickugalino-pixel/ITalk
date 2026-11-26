import { Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Column, UpdateDateColumn } from 'typeorm';
import { Message } from '../../messages/entities/message.entity.js';
import { User } from '../../users/entities/user.entity.js';
import type { Relation } from 'typeorm';

@Entity('message_status')
@Index('uq_message_status_recipient', ['messageId', 'userId'], { unique: true })
@Index('ix_message_status_user', ['userId'])
export class MessageStatus {
  @PrimaryGeneratedColumn({ name: 'status_id', type: 'int', unsigned: true }) statusId!: number;
  @Column({ name: 'message_id', type: 'int', unsigned: true }) messageId!: number;
  @Column({ name: 'user_id', type: 'char', length: 36 }) userId!: string;
  @ManyToOne(() => Message, (message) => message.statuses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'message_id', referencedColumnName: 'messageId' }) message!: Relation<Message>;
  @ManyToOne(() => User, (user) => user.messageStatuses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'userId' }) user!: Relation<User>;
  @Column({ type: 'enum', enum: ['sent', 'delivered', 'read'], default: 'sent' }) status!: 'sent' | 'delivered' | 'read';
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' }) updatedAt!: Date;
}
