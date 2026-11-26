import { CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Column } from 'typeorm';
import { Message } from '../../messages/entities/message.entity.js';
import type { Relation } from 'typeorm';

@Entity('message_attachments')
export class MessageAttachment {
  @PrimaryGeneratedColumn({ name: 'attachment_id', type: 'int', unsigned: true }) attachmentId!: number;
  @Column({ name: 'message_id', type: 'int', unsigned: true }) messageId!: number;
  @ManyToOne(() => Message, (message) => message.attachments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'message_id', referencedColumnName: 'messageId' }) message!: Relation<Message>;
  @Column({ name: 'file_name', length: 255 }) fileName!: string;
  @Column({ name: 'file_path', length: 1000 }) filePath!: string;
  @Column({ name: 'mime_type', length: 150 }) mimeType!: string;
  @Column({ name: 'file_size', type: 'int', unsigned: true }) fileSize!: number;
  @CreateDateColumn({ name: 'uploaded_at', type: 'datetime' }) uploadedAt!: Date;
}
