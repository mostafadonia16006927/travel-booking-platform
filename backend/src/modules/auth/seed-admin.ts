import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class SeedAdminService implements OnModuleInit {
  private readonly logger = new Logger(SeedAdminService.name);

  constructor(
    private usersService: UsersService,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin seed');
      return;
    }

    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      this.logger.log(`Admin account already exists: ${email}`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await this.usersService.create({
      name: 'Administrator',
      email: email.toLowerCase(),
      passwordHash,
      role: 'admin',
      providerId: null,
      status: 'active',
      preferredCurrency: 'EGP',
      mustChangePassword: false,
      termsAcceptedAt: new Date(),
    } as any);

    this.logger.log(`✅ Seeded admin account: ${email}`);
  }
}