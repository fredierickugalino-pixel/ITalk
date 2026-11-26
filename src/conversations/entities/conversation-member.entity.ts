import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Column } from 'typeorm';
import { Conversation } from './conversation.entity.js';
import { User } from '../../users/entities/user.entity.js';
import type { Relation } from 'typeorm';

@Entity('conversation_members')
@Index('uq_conversation_members_pair', ['conversationId', 'userId'], { unique: true })
@Index('ix_conversation_members_user', ['userId'])
export class ConversationMember {
  @PrimaryGeneratedColumn({ name: 'member_id', type: 'int', unsigned: true }) memberId!: number;
  @Column({ name: 'conversation_id', type: 'int', unsigned: true }) conversationId!: number;
  @Column({ name: 'user_id', type: 'char', length: 36 }) userId!: string;
  @ManyToOne(() => Conversation, (conversation) => conversation.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id', referencedColumnName: 'conversationId' }) conversation!: Relation<Conversation>;
  @ManyToOne(() => User, (user) => user.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'userId' }) user!: Relation<User>;
  @CreateDateColumn({ name: 'joined_at', type: 'datetime' }) joinedAt!: Date;
}
