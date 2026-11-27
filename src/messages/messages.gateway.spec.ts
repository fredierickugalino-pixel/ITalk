import { MessagesGateway } from './messages.gateway.js';

describe('MessagesGateway', () => {
  it('acknowledges a message after it has been saved and broadcast', async () => {
    const message = { messageId: 7, conversationId: 3, messageContent: 'Hello' };
    const emit = vi.fn();
    const messages = { send: vi.fn().mockResolvedValue(message) };
    const gateway = new MessagesGateway({} as never, {} as never, {} as never, messages as never);
    gateway.server = { to: vi.fn().mockReturnValue({ emit }) } as never;
    const client = { data: { user: { userId: 'sender-id', username: 'sender' } } };
    const ack = vi.fn();

    await gateway.send(client as never, { conversationId: 3, messageContent: 'Hello' }, ack);

    expect(messages.send).toHaveBeenCalledWith('sender-id', {
      conversationId: 3,
      messageContent: 'Hello',
      messageType: 'text',
    });
    expect(emit).toHaveBeenCalledWith('receive_message', message);
    expect(ack).toHaveBeenCalledWith({ message });
  });
});
