import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}
  private safe(user: User) {
    const { password: _password, ...result } = user;
    return result;
  }
  async findAll() { return (await this.users.find({ order: { createdAt: 'DESC' }, take: 100 })).map((user) => this.safe(user)); }
  async search(query: string) {
    const term = `%${query.trim()}%`;
    return (await this.users.createQueryBuilder('user')
      .where('user.username LIKE :term OR user.firstname LIKE :term OR user.lastname LIKE :term', { term })
      .andWhere('LOWER(user.accountStatus) = :active', { active: 'active' })
      .take(50)
      .getMany()).map((user) => this.safe(user));
  }
  async findOne(id: string) { const user = await this.users.findOneBy({ userId: id }); if (!user) throw new NotFoundException('User not found'); return this.safe(user); }
  async update(id: string, actorId: string, changes: UpdateUserDto) {
    if (id !== actorId) throw new ForbiddenException('You can only update your own account');
    try { const result = await this.users.update({ userId: id }, changes); if (!result.affected) throw new NotFoundException('User not found'); }
    catch (error) { if ((error as { code?: string }).code === 'ER_DUP_ENTRY') throw new ConflictException('Username or email is already in use'); throw error; }
    return this.findOne(id);
  }
  async remove(id: string, actorId: string) {
    if (id !== actorId) throw new ForbiddenException('You can only delete your own account');
    try { const result = await this.users.delete({ userId: id }); if (!result.affected) throw new NotFoundException('User not found'); }
    catch (error) { if ((error as { code?: string }).code === 'ER_ROW_IS_REFERENCED_2') throw new ConflictException('Account owns conversations and cannot be deleted yet'); throw error; }
  }
}
