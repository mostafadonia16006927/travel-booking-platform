import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

export interface AuditEntry {
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private auditModel: Model<AuditLogDocument>,
  ) {}

  async log(entry: AuditEntry) {
    try {
      return await this.auditModel.create({
        ...entry,
        targetId: entry.targetId ?? null,
        details: entry.details ?? {},
      });
    } catch (err) {
      // Audit failure must not crash the request — just log it.
      this.logger.error(`Failed to write audit log: ${err}`);
      return null;
    }
  }

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.auditModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.auditModel.countDocuments().exec(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}