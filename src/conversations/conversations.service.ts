import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Conversation } from './entities/conversation.entity.js';
import { ConversationMember } from './entities/conversation-member.entity.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';

@Injectable()
export class ConversationsService {
  constructor(@InjectRepository(Conversation) private readonly conversations: Repository<Conversation>,
    @InjectRepository(ConversationMember) private readonly members: Repository<ConversationMember>,
    @InjectRepository(User) private readonly users: Repository<User>, private readonly dataSource: DataSource) {}

  async create(actorId: string, input: CreateConversationDto) {
    const memberIds = [...new Set([actorId, ...input.memberIds])];
    if (input.conversationType === 'private' && memberIds.length !== 2) throw new ConflictException('Private conversations require exactly two users');
    if (input.conversationType === 'group' && memberIds.length < 2) throw new ConflictException('Group conversations require at least two users');
    const found = await this.users.createQueryBuilder('user')
      .where('user.userId IN (:...memberIds)', { memberIds })
      .andWhere('LOWER(user.accountStatus) = :active', { active: 'active' })
      .getCount();
    if (found !== memberIds.length) throw new NotFoundException('One or more active users were not found');
    const conversationId = await this.dataSource.transaction(async (manager) => {
      const conversationRepo = manager.getRepository(Conversation);
      const conversation = await conversationRepo.save(conversationRepo.create({ conversationType: input.conversationType,
        conversationName: input.conversationType === 'group' ? input.conversationName ?? null : null, createdBy: actorId }));
      const memberRepo = manager.getRepository(ConversationMember);
      await memberRepo.insert(memberIds.map((userId) => ({ conversationId: conversation.conversationId, userId })));
      return conversation.conversationId;
    });
    return this.getForMember(conversationId, actorId);
  }
  async list(actorId: string) {
    const rows = await this.members.find({ where: { userId: actorId }, relations: { conversation: { members: { user: true } } }, order: { joinedAt: 'DESC' } });
    return rows.map((row) => row.conversation);
  }
  async getForMember(id: number, actorId: string) {
    const row = await this.members.findOne({ where: { conversationId: id, userId: actorId }, relations: { conversation: { members: { user: true } } } });
    if (!row) throw new NotFoundException('Conversation not found');
    return row.conversation;
  }
  async update(id: number, actorId: string, input: UpdateConversationDto) {
    const conversation = await this.getForMember(id, actorId);
    if (conversation.createdBy !== actorId) throw new ForbiddenException('Only the conversation creator can update it');
    await this.conversations.update({ conversationId: id, createdBy: actorId }, input);
    return this.getForMember(id, actorId);
  }
  async remove(id: number, actorId: string) {
    const conversation = await this.getForMember(id, actorId);
    if (conversation.createdBy !== actorId) throw new ForbiddenException('Only the conversation creator can delete it');
    await this.conversations.delete({ conversationId: id, createdBy: actorId });
  }
  async addMember(id: number, actorId: string, userId: string) {
    const conversation = await this.getForMember(id, actorId);
    if (conversation.createdBy !== actorId) throw new ForbiddenException('Only the conversation creator can add members');
    if (conversation.conversationType !== 'group') throw new ConflictException('Members can only be added to group conversations');
    const activeUserCount = await this.users.createQueryBuilder('user')
      .where('user.userId = :userId', { userId })
      .andWhere('LOWER(user.accountStatus) = :active', { active: 'active' })
      .getCount();
    if (!activeUserCount) throw new NotFoundException('Active user not found');
    try { await this.members.insert({ conversationId: id, userId }); }
    catch (error) { if ((error as { code?: string }).code === 'ER_DUP_ENTRY') throw new ConflictException('User is already a member'); throw error; }
    return this.getForMember(id, actorId);
  }
  async removeMember(id: number, actorId: string, userId: string) {
    const conversation = await this.getForMember(id, actorId);
    if (conversation.createdBy !== actorId && actorId !== userId) throw new ForbiddenException('Only creator can remove another member');
    if (conversation.conversationType === 'private') throw new ConflictException('Private conversation membership cannot be removed');
    const result = await this.members.delete({ conversationId: id, userId });
    if (!result.affected) throw new NotFoundException('Conversation member not found');
  }
}
