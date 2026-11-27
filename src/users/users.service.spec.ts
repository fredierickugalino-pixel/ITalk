import { UsersService } from './users.service.js';
import type { User } from './entities/user.entity.js';

describe('UsersService', () => {
  it('returns only active accounts from people search', async () => {
    const user = { userId: 'user-id', username: 'maya', firstname: 'Maya', lastname: 'Lee', accountStatus: 'active' } as User;
    const builder = {
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([user]),
    };
    const repository = { createQueryBuilder: vi.fn().mockReturnValue(builder) };
    const service = new UsersService(repository as never);

    const result = await service.search('maya');

    expect(builder.andWhere).toHaveBeenCalledWith('LOWER(user.accountStatus) = :active', { active: 'active' });
    expect(result).toEqual([user]);
  });
});
