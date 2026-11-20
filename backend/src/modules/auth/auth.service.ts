import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtPayload } from '../../common/types/jwt-payload.type';

const BCRYPT_ROUNDS = 12;
const MAX_FAILED = 5;            // ACC-05
const LOCK_MS = 15 * 60 * 1000;  // ACC-05: 15 minutes

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwt: JwtService,
  ) {}

  // ─── Register (ACC-01) ───
  async register(dto: RegisterDto) {
    if (!dto.termsAccepted) {
      throw new BadRequestException('Terms and privacy consent is required');
    }
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: 'traveler',
      status: 'active',
      providerId: null,
      preferredCurrency: 'EGP',
      mustChangePassword: false,
      termsAcceptedAt: new Date(),
    } as any);

    return this.usersService.toSafe(user);
  }

  // ─── Login (ACC-04, ACC-05) ───
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email, true);

    // Generic failure message — never leak whether email exists (ACC-04)
    if (!user) throw new UnauthorizedException('Invalid email or password');

    if (user.status === 'suspended') {
      throw new ForbiddenException('Account suspended');
    }
    if (user.status === 'deactivated') {
      throw new ForbiddenException('Account deactivated');
    }

    // Check lockout (ACC-05)
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new ForbiddenException(
        `Account locked. Try again in ${mins} minute(s).`,
      );
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      // increment failed counter, lock if threshold reached
      const attempts = (user.failedLoginAttempts ?? 0) + 1;
      const update: Record<string, unknown> = {
        failedLoginAttempts: attempts,
      };
      if (attempts >= MAX_FAILED) {
        update.lockedUntil = new Date(Date.now() + LOCK_MS);
        update.failedLoginAttempts = 0;
      }
      await this.usersService.update(String(user._id), update as any);
      throw new UnauthorizedException('Invalid email or password');
    }

    // Success — reset counters
    await this.usersService.update(String(user._id), {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    } as any);

    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      providerId: user.providerId,
      mustChangePassword: user.mustChangePassword,
    };
    const accessToken = await this.jwt.signAsync(payload);

    return { accessToken, user: this.usersService.toSafe(user) };
  }

  // ─── Change password (ACC-08) ───
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findById(userId);
    const withHash = await this.usersService.findByEmail(user.email, true);
    if (!withHash) throw new UnauthorizedException('User not found');

    const ok = await bcrypt.compare(dto.currentPassword, withHash.passwordHash);
    if (!ok) throw new BadRequestException('Current password is incorrect');

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.usersService.update(userId, {
      passwordHash,
      mustChangePassword: false,
    } as any);

    return { message: 'Password changed' };
  }
}