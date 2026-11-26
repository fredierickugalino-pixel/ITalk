import { User } from '../users/entities/user.entity.js';
import { Conversation } from '../conversations/entities/conversation.entity.js';
import { ConversationMember } from '../conversations/entities/conversation-member.entity.js';
import { Message } from '../messages/entities/message.entity.js';
import { MessageAttachment } from '../attachments/entities/message-attachment.entity.js';
import { MessageStatus } from '../message-status/entities/message-status.entity.js';

describe('TypeORM entities', () => {
  it('loads all related entity classes in ESM without circular initialization errors', () => {
    expect([User, Conversation, ConversationMember, Message, MessageAttachment, MessageStatus]).toHaveLength(6);
  });
});
