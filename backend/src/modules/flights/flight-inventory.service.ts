import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import { Model, Types } from 'mongoose';
import { Cabin, CabinDocument } from './schemas/cabin.schema';

/** Seat holds live with cabin counters in one Mongo document so every capacity change is atomic. */
@Injectable()
export class FlightInventoryService {
  static readonly HOLD_TTL_MS = 15 * 60 * 1000;

  constructor(@InjectModel(Cabin.name) private readonly cabinModel: Model<CabinDocument>) {}

  async hold(cabinId: string, quantity: number, ownerId: string) {
    if (!Types.ObjectId.isValid(cabinId)) throw new BadRequestException('Invalid cabin identifier');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9) throw new BadRequestException('Hold quantity must be between 1 and 9');
    if (!ownerId) throw new BadRequestException('An authenticated booking owner is required');
    const holdId = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + FlightInventoryService.HOLD_TTL_MS);
    const cabin = await this.cabinModel.findOneAndUpdate(
      {
        _id: cabinId,
        isActive: true,
        $expr: { $gte: [{ $subtract: ['$capacity', { $add: ['$heldSeats', '$bookedSeats'] }] }, quantity] },
      },
      { $inc: { heldSeats: quantity }, $push: { holds: { holdId, ownerId, quantity, expiresAt, status: 'active' } } },
      { new: true },
    ).lean();
    if (!cabin) throw new BadRequestException('Cabin not found, inactive, or insufficient seats');
    return { holdId, cabinId: String(cabin._id), flightId: String(cabin.flightId), ownerId, quantity, expiresAt, status: 'active' };
  }

  async confirm(holdId: string, ownerId?: string) {
    const cabin = await this.findCabinWithHold(holdId);
    const hold = cabin.holds.find((entry) => entry.holdId === holdId);
    if (!hold) throw new NotFoundException('Inventory hold not found');
    if (ownerId && hold.ownerId !== ownerId) throw new BadRequestException('This hold belongs to another booking owner');
    if (hold.status === 'confirmed') return this.formatHold(cabin, hold);
    if (hold.status !== 'active') throw new BadRequestException(`Cannot confirm a ${hold.status} hold`);
    if (hold.expiresAt <= new Date()) {
      await this.release(holdId, ownerId, true);
      throw new BadRequestException('Inventory hold has expired');
    }
    const result = await this.cabinModel.findOneAndUpdate(
      { _id: cabin._id, holds: { $elemMatch: { holdId, status: 'active', expiresAt: { $gt: new Date() }, ...(ownerId ? { ownerId } : {}) } } },
      { $set: { 'holds.$.status': 'confirmed' }, $inc: { heldSeats: -hold.quantity, bookedSeats: hold.quantity } },
      { new: true },
    ).lean();
    if (!result) throw new BadRequestException('Inventory hold is no longer active');
    return this.formatHold(result, result.holds.find((entry) => entry.holdId === holdId)!);
  }

  async release(holdId: string, ownerId?: string, expired = false) {
    const cabin = await this.findCabinWithHold(holdId);
    const hold = cabin.holds.find((entry) => entry.holdId === holdId);
    if (!hold) throw new NotFoundException('Inventory hold not found');
    if (ownerId && hold.ownerId !== ownerId) throw new BadRequestException('This hold belongs to another booking owner');
    if (hold.status === 'released' || hold.status === 'expired') return this.formatHold(cabin, hold);
    if (hold.status !== 'active') throw new BadRequestException('Confirmed inventory cannot be released as a hold');
    const result = await this.cabinModel.findOneAndUpdate(
      { _id: cabin._id, holds: { $elemMatch: { holdId, status: 'active', ...(ownerId ? { ownerId } : {}) } } },
      { $set: { 'holds.$.status': expired ? 'expired' : 'released' }, $inc: { heldSeats: -hold.quantity } },
      { new: true },
    ).lean();
    if (!result) return this.getHold(holdId, ownerId);
    return this.formatHold(result, result.holds.find((entry) => entry.holdId === holdId)!);
  }

  async getHold(holdId: string, ownerId?: string) {
    const cabin = await this.findCabinWithHold(holdId);
    const hold = cabin.holds.find((entry) => entry.holdId === holdId);
    if (!hold || (ownerId && hold.ownerId !== ownerId)) throw new NotFoundException('Inventory hold not found');
    return this.formatHold(cabin, hold);
  }

  /** Called every minute; repeated sweeps are safe and idempotent. */
  @Cron(CronExpression.EVERY_MINUTE)
  async expireDueHolds(now = new Date()) {
    const cabins = await this.cabinModel.find({ 'holds.status': 'active', 'holds.expiresAt': { $lte: now } }).select('_id holds').lean();
    let expired = 0;
    for (const cabin of cabins) {
      for (const hold of cabin.holds) {
        if (hold.status === 'active' && hold.expiresAt <= now) {
          await this.release(hold.holdId, undefined, true);
          expired += 1;
        }
      }
    }
    return expired;
  }

  private async findCabinWithHold(holdId: string) {
    const cabin = await this.cabinModel.findOne({ 'holds.holdId': holdId }).lean();
    if (!cabin) throw new NotFoundException('Inventory hold not found');
    return cabin;
  }

  private formatHold(cabin: any, hold: any) {
    return { holdId: hold.holdId, cabinId: String(cabin._id), flightId: String(cabin.flightId), ownerId: hold.ownerId, quantity: hold.quantity, expiresAt: hold.expiresAt, status: hold.status };
  }
}
