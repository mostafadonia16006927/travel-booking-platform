@Schema({ timestamps: { createdAt: 'acceptedAt', updatedAt: false } })
export class PolicyAcceptance {
  @Prop({ type: Types.ObjectId, required: true, index: true }) bookingId: Types.ObjectId;
  @Prop({ required: true, enum: ['flight', 'hotel'] }) bookingType: string;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) userId: Types.ObjectId;
}
export const PolicyAcceptanceSchema = SchemaFactory.createForClass(PolicyAcceptance);