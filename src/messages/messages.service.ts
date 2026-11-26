import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Message } from './entities/message.entity.js';
import { ConversationMember } from '../conversations/entities/conversation-member.entity.js';
import { MessageStatus } from '../message-status/entities/message-status.entity.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';

@Injectable()
export class MessagesService {
  constructor(@InjectRepository(Message) private readonly messages: Repository<Message>,
    @InjectRepository(ConversationMember) private readonly members: Repository<ConversationMember>,
    @InjectRepository(MessageStatus) private readonly statuses: Repository<MessageStatus>,
    private readonly dataSource: DataSource) {}

  async send(senderId: string, input: CreateMessageDto) {
    const membership = await this.members.find({ where: { conversationId: input.conversationId }, select: { userId: true } });
    if (!membership.some((member) => member.userId === senderId)) throw new NotFoundException('Conversation not found');
    const recipients = membership.map((member) => member.userId).filter((userId) => userId !== senderId);
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Message);
      const message = await repo.save(repo.create({ conversationId: input.conversationId, senderId,
        messageContent: input.messageContent.trim(), messageType: input.messageType ?? 'text' }));
      if (recipients.length) await manager.getRepository(MessageStatus).insert(recipients.map((userId) => ({ messageId: message.messageId, userId, status: 'sent' as const })));
      return repo.findOne({ where: { messageId: message.messageId }, relations: { sender: true } });
    });
  }
  async listConversation(conversationId: number, actorId: string) {
    if (!(await this.members.existsBy({ conversationId, userId: actorId }))) throw new NotFoundException('Conversation not found');
    return this.messages.find({ where: { conversationId, isDeleted: false }, relations: { sender: true, statuses: true, attachments: true }, order: { sentAt: 'ASC' }, take: 500 });
  }
  async get(id: number, actorId: string) {
    const message = await this.messages.findOne({ where: { messageId: id, isDeleted: false }, relations: { sender: true, statuses: true, attachments: true } });
    if (!message || !(await this.members.existsBy({ conversationId: message.conversationId, userId: actorId }))) throw new NotFoundException('Message not found');
    return message;
  }
  async update(id: number, actorId: string, input: UpdateMessageDto) {
    const message = await this.get(id, actorId);
    if (message.senderId !== actorId) throw new ForbiddenException('Only the sender can edit this message');
    await this.messages.update({ messageId: id, senderId: actorId, isDeleted: false }, { messageContent: input.messageContent.trim() });
    return this.get(id, actorId);
  }
  async remove(id: number, actorId: string) {
    const message = await this.get(id, actorId);
    if (message.senderId !== actorId) throw new ForbiddenException('Only the sender can delete this message');
    await this.messages.update({ messageId: id, senderId: actorId }, { isDeleted: true, messageContent: '[deleted]' });
  }
  async updateStatus(id: number, actorId: string, status: 'delivered' | 'read') {
    const message = await this.messages.findOneBy({ messageId: id, isDeleted: false });
    if (!message || !(await this.members.existsBy({ conversationId: message.conversationId, userId: actorId }))) throw new NotFoundException('Message not found');
    const current = await this.statuses.findOneBy({ messageId: id, userId: actorId });
    if (!current) throw new ForbiddenException('Only an addressed recipient can update message status');
    if (current.status === 'read' && status === 'delivered') return current;
    const update = this.statuses.createQueryBuilder().update(MessageStatus).set({ status })
      .where('message_id = :id AND user_id = :actorId', { id, actorId });
    if (status === 'delivered') update.andWhere("status <> 'read'");
    await update.execute();
    return this.statuses.findOneByOrFail({ messageId: id, userId: actorId });
  }
}
