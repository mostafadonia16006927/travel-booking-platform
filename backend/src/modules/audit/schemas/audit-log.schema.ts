import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: true, collection: 'audit_logs' })
export class AuditLog {
  @Prop({ required: true })
  adminId: string;

  @Prop({ required: true })
  adminEmail: string;

  @Prop({ required: true })
  action: string; // 'suspend_user', 'create_moderator', 'reset_password', ...

  @Prop({ required: true })
  targetType: string; // 'user', 'provider', 'post', 'itinerary', ...

  @Prop({ type: String, default: null })
  targetId: string | null;

  @Prop({ type: Object, default: {} })
  details: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);