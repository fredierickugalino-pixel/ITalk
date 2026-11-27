import { Ack, ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Server, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { ConversationMember } from '../conversations/entities/conversation-member.entity.js';
import { MessagesService } from './messages.service.js';
import { isActiveAccountStatus } from '../users/account-status.js';

type SocketUser = Pick<User, 'userId' | 'username'>;
type AuthSocket = Socket & { data: { user?: SocketUser } };

@WebSocketGateway({ namespace: '/messages', cors: { origin: process.env.CORS_ORIGIN?.split(',') ?? false } })
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  constructor(private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(ConversationMember) private readonly members: Repository<ConversationMember>,
    private readonly messages: MessagesService) {}

  async handleConnection(client: AuthSocket) {
    try {
      const authToken = client.handshake.auth?.token as string | undefined;
      const header = client.handshake.headers.authorization;
      const token = (authToken ?? header)?.replace(/^Bearer\s+/i, '');
      if (!token) throw new Error('missing token');
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      const user = await this.users.findOneBy({ userId: payload.sub });
      if (!user || !isActiveAccountStatus(user.accountStatus)) throw new Error('inactive user');
      client.data.user = { userId: user.userId, username: user.username };
    } catch {
      client.emit('connect_error', { message: 'Authentication required' });
      client.disconnect(true);
    }
  }

  handleDisconnect(_client: Socket) {}
  private requireUser(client: AuthSocket): SocketUser {
    if (!client.data.user) throw new WsException('Authentication required');
    return client.data.user;
  }
  private room(id: number) { return `conversation:${id}`; }

  @SubscribeMessage('join_conversation')
  async join(@ConnectedSocket() client: AuthSocket, @MessageBody() body: { conversationId?: number }) {
    const user = this.requireUser(client);
    if (!Number.isInteger(body?.conversationId) || !await this.members.existsBy({ conversationId: body.conversationId, userId: user.userId })) throw new WsException('Conversation not found');
    await client.join(this.room(body.conversationId!));
    return { event: 'joined_conversation', data: { conversationId: body.conversationId } };
  }

  @SubscribeMessage('leave_conversation')
  async leave(@ConnectedSocket() client: AuthSocket, @MessageBody() body: { conversationId?: number }) {
    this.requireUser(client);
    if (!Number.isInteger(body?.conversationId)) throw new WsException('Invalid conversation id');
    await client.leave(this.room(body.conversationId!));
    return { event: 'left_conversation', data: { conversationId: body.conversationId } };
  }

  @SubscribeMessage('send_message')
  async send(@ConnectedSocket() client: AuthSocket, @MessageBody() body: { conversationId?: number; messageContent?: string },
    @Ack() ack: (result: { message?: unknown; error?: string }) => void) {
    try {
      const user = this.requireUser(client);
      if (!Number.isInteger(body?.conversationId) || typeof body.messageContent !== 'string' || !body.messageContent.trim() || body.messageContent.length > 10000) throw new WsException('Invalid message');
      const message = await this.messages.send(user.userId, { conversationId: body.conversationId!, messageContent: body.messageContent, messageType: 'text' });
      this.server.to(this.room(body.conversationId!)).emit('receive_message', message);
      ack({ message });
    } catch (error) {
      ack({ error: error instanceof Error ? error.message : 'Message could not be sent.' });
    }
  }

  @SubscribeMessage('message_delivered')
  async delivered(@ConnectedSocket() client: AuthSocket, @MessageBody() body: { messageId?: number }) {
    const user = this.requireUser(client);
    if (!Number.isInteger(body?.messageId)) throw new WsException('Invalid message id');
    const status = await this.messages.updateStatus(body.messageId!, user.userId, 'delivered');
    const message = await this.messages.get(body.messageId!, user.userId);
    this.server.to(this.room(message.conversationId)).emit('message_delivered', status);
    return status;
  }

  @SubscribeMessage('message_read')
  async read(@ConnectedSocket() client: AuthSocket, @MessageBody() body: { messageId?: number }) {
    const user = this.requireUser(client);
    if (!Number.isInteger(body?.messageId)) throw new WsException('Invalid message id');
    const status = await this.messages.updateStatus(body.messageId!, user.userId, 'read');
    const message = await this.messages.get(body.messageId!, user.userId);
    this.server.to(this.room(message.conversationId)).emit('message_read', status);
    return status;
  }
}
