import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { MessagesService } from './messages.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}
  @Post() send(@Body() body: CreateMessageDto, @Req() req: AuthenticatedRequest) { return this.messages.send(req.user.userId, body); }
  @Get('conversation/:conversationId') list(@Param('conversationId', ParseIntPipe) conversationId: number, @Req() req: AuthenticatedRequest) { return this.messages.listConversation(conversationId, req.user.userId); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) { return this.messages.get(id, req.user.userId); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateMessageDto, @Req() req: AuthenticatedRequest) { return this.messages.update(id, req.user.userId, body); }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) { return this.messages.remove(id, req.user.userId); }
  @Patch(':id/status') status(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateStatusDto, @Req() req: AuthenticatedRequest) { return this.messages.updateStatus(id, req.user.userId, body.status); }
}
