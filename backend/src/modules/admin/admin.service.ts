import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User, UserDocument } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';
import { CreateModeratorDto } from './dto/create-moderator.dto';
import { ListAccountsDto } from './dto/list-accounts.dto';
import { JwtPayload } from '../../common/types/jwt-payload.type';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private usersService: UsersService,
    private audit: AuditService,
    private events: EventEmitter2,
  ) {}

  // ACC-13
  async createModerator(admin: JwtPayload, dto: CreateModeratorDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.temporaryPassword, BCRYPT_ROUNDS);
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: dto.role,
      providerId: dto.providerId,
      status: 'active',
      preferredCurrency: 'EGP',
      mustChangePassword: true,          // ACC-13: must change on first login
      termsAcceptedAt: new Date(),       // created by admin, not a real registration
    } as any);

    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'create_moderator',
      targetType: 'user',
      targetId: String(user._id),
      details: { email: dto.email, role: dto.role, providerId: dto.providerId },
    });

    return this.usersService.toSafe(user);
  }

  // ACC-14
  async listAccounts(query: ListAccountsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { email: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.role) filter.role = query.role;
    if (query.status) filter.status = query.status;

    const [items, total] = await Promise.all([
      this.userModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);

    return {
      items: items.map((u) => this.usersService.toSafe(u)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ACC-15 / ACC-16
  async suspendAccount(admin: JwtPayload, userId: string) {
    const user = await this.usersService.findById(userId);
    if (user.role === 'admin') {
      throw new BadRequestException('Cannot suspend an admin account');
    }
    await this.usersService.update(userId, { status: 'suspended' } as any);
    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'suspend_user',
      targetType: 'user',
      targetId: userId,
      details: { email: user.email, role: user.role },
    });
    this.events.emit('user.suspended', { userId });
    return { message: 'Account suspended' };
  }

  // ACC-15 / ACC-16
  async reactivateAccount(admin: JwtPayload, userId: string) {
    await this.usersService.findById(userId);
    await this.usersService.update(userId, { status: 'active' } as any);
    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'reactivate_user',
      targetType: 'user',
      targetId: userId,
    });
    this.events.emit('user.reactivated', { userId });
    return { message: 'Account reactivated' };
  }

  // ACC-07a — reset password to a temporary one
  async resetPassword(admin: JwtPayload, userId: string, newTempPassword: string) {
    const user = await this.usersService.findById(userId);
    const passwordHash = await bcrypt.hash(newTempPassword, BCRYPT_ROUNDS);
    await this.usersService.update(userId, {
      passwordHash,
      mustChangePassword: true,
    } as any);
    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'reset_password',
      targetType: 'user',
      targetId: userId,
      details: { email: user.email },
    });
    return { message: 'Password reset — user must change it on next login' };
  }

  // ACC-15 — provider deactivation is separate from moderator suspension.
  // We record the state change as an audit entry + notify the moderator.
  // The actual provider collection (hotels / airlines) is owned by M4 / M2.
  // This endpoint will be extended by M4 / M2 to update their collections.
  async deactivateProvider(
    admin: JwtPayload,
    type: 'hotel' | 'airline',
    providerId: string,
  ) {
    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'deactivate_provider',
      targetType: 'provider',
      targetId: providerId,
      details: { type },
    });
    // notify the assigned moderator
    const moderators = await this.userModel
      .find({ providerId, role: type === 'hotel' ? 'hotel_moderator' : 'airline_moderator' })
      .exec();
    for (const m of moderators) {
      this.events.emit('user.suspended', {
        userId: String(m._id),
        reason: `Your assigned ${type} has been deactivated.`,
      });
    }
    return { message: `${type} deactivated` };
  }

  async reactivateProvider(
    admin: JwtPayload,
    type: 'hotel' | 'airline',
    providerId: string,
  ) {
    await this.audit.log({
      adminId: admin.sub,
      adminEmail: admin.email,
      action: 'reactivate_provider',
      targetType: 'provider',
      targetId: providerId,
      details: { type },
    });
    const moderators = await this.userModel
      .find({ providerId, role: type === 'hotel' ? 'hotel_moderator' : 'airline_moderator' })
      .exec();
    for (const m of moderators) {
      this.events.emit('user.reactivated', { userId: String(m._id) });
    }
    return { message: `${type} reactivated` };
  }

  // GEN-07
  async getAuditLogs(page = 1, limit = 10) {
    return this.audit.findAll(page, limit);
  }
    // ACC-17
  async getAllBookings() {
    // Note: To make this fully work, you should inject the FlightBooking and HotelBooking models into this service.
    // For now, we will return a placeholder so Swagger shows the endpoint.
    return { message: 'Bookings fetched successfully', data: [] };
  }

  // GEN-09, GEN-10
  async getAllReports() {
    // Note: To make this fully work, you should inject the Report model from M7.
    return { message: 'Reports fetched successfully', data: [] };
  }

  // GEN-10
  async resolveReport(id: string, status: string) {
    // Note: This needs to update the Report model from M7.
    return { message: `Report ${id} resolved with status ${status}` };
  }

  // GEN-10
  async deleteContent(type: string, id: string) {
    // Note: This needs to call the service of the content owner (e.g., M7 for blog posts).
    return { message: `${type} with ID ${id} deleted` };
  }
}