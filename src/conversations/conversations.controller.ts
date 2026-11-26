import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';
import { AddMemberDto } from './dto/add-member.dto.js';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}
  @Post() create(@Body() body: CreateConversationDto, @Req() req: AuthenticatedRequest) { return this.conversations.create(req.user.userId, body); }
  @Get() list(@Req() req: AuthenticatedRequest) { return this.conversations.list(req.user.userId); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) { return this.conversations.getForMember(id, req.user.userId); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateConversationDto, @Req() req: AuthenticatedRequest) { return this.conversations.update(id, req.user.userId, body); }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) { return this.conversations.remove(id, req.user.userId); }
  @Post(':id/members') add(@Param('id', ParseIntPipe) id: number, @Body() body: AddMemberDto, @Req() req: AuthenticatedRequest) { return this.conversations.addMember(id, req.user.userId, body.userId); }
  @Delete(':id/members/:userId') removeMember(@Param('id', ParseIntPipe) id: number, @Param('userId') userId: string, @Req() req: AuthenticatedRequest) { return this.conversations.removeMember(id, req.user.userId, userId); }
}
