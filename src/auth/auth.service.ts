import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity.js';
import { RegisterDto } from './dto/register.dto.js';
import { isActiveAccountStatus } from '../users/account-status.js';

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>, private readonly jwt: JwtService) {}

  async register(input: RegisterDto) {
    if (input.password !== input.confirmPassword) throw new BadRequestException('Passwords do not match');
    const user = this.users.create({
      firstname: input.firstname.trim(), lastname: input.lastname.trim(), username: input.username.trim(),
      email: input.email.trim().toLowerCase(), password: await bcrypt.hash(input.password, 12), accountStatus: 'active',
    });
    try { await this.users.save(user); }
    catch (error) {
      if ((error as { code?: string }).code === 'ER_DUP_ENTRY') throw new ConflictException('Username or email is already registered');
      throw error;
    }
    return this.publicUser(user);
  }

  async login(identifier: string, password: string) {
    const normalized = identifier.trim().toLowerCase();
    const user = await this.users.createQueryBuilder('user').addSelect('user.password')
      .where('LOWER(user.email) = :normalized OR LOWER(user.username) = :normalized', { normalized }).getOne();
    const valid = await bcrypt.compare(password, user?.password ?? '$2b$12$C6UzMDM.H6dfI/f/IKcEe.0aWcQp7ltQW.qr5zYs8sMSvh5tHGQ3K');
    if (!valid || !user || !isActiveAccountStatus(user.accountStatus)) throw new UnauthorizedException('Invalid credentials or inactive account');
    const accessToken = await this.jwt.signAsync({ sub: user.userId, username: user.username });
    return { accessToken, tokenType: 'Bearer', expiresIn: process.env.JWT_EXPIRES_IN ?? '1h', user: this.publicUser(user) };
  }

  publicUser(user: User) {
    return { userId: user.userId, username: user.username, firstname: user.firstname, lastname: user.lastname,
      email: user.email, profilePicture: user.profilePicture, accountStatus: user.accountStatus, createdAt: user.createdAt };
  }
}
