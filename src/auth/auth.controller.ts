import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { AuthenticatedRequest } from './auth.guard.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') @Public() register(@Body() body: RegisterDto) { return this.auth.register(body); }
  @Post('login') @Public() @HttpCode(HttpStatus.OK) login(@Body() body: LoginDto) { return this.auth.login(body.identifier, body.password); }
  @Get('profile') profile(@Req() req: AuthenticatedRequest) { return this.auth.publicUser(req.user as never); }
}
