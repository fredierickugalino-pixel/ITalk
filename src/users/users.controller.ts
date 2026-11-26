import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { AuthService } from '../auth/auth.service.js';
import { RegisterDto } from '../auth/dto/register.dto.js';
import { UsersService } from './users.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService, private readonly auth: AuthService) {}
  @Post() create(@Body() body: RegisterDto) { return this.auth.register(body); }
  @Get('search') search(@Query('q') q = '') { return this.users.search(q); }
  @Get() findAll() { return this.users.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.users.findOne(id); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: UpdateUserDto, @Req() req: AuthenticatedRequest) { return this.users.update(id, req.user.userId, body); }
  @Delete(':id') remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) { return this.users.remove(id, req.user.userId); }
}
