import { validate } from 'class-validator';
import { CreateConversationDto } from './create-conversation.dto.js';

describe('CreateConversationDto', () => {
  it.each([
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400e29b41d4a716446655440000',
    'legacy-user-id',
  ])('accepts a database user ID within the column limit: %s', async (userId) => {
    const input = Object.assign(new CreateConversationDto(), {
      conversationType: 'private',
      memberIds: [userId],
    });

    expect(await validate(input)).toEqual([]);
  });

  it('rejects empty and oversized IDs', async () => {
    const input = Object.assign(new CreateConversationDto(), {
      conversationType: 'private',
      memberIds: ['', 'x'.repeat(37)],
    });

    expect(await validate(input)).not.toEqual([]);
  });
});
