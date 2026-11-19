import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';

/**
 * READ-ONLY bridge to the hotel reservations that Member 5 owns.
 *
 * Hotels need to know which rooms are taken, but M5's module also needs Hotels,
 * so instead of importing M5's module (circular dependency) we read M5's
 * collection directly. If M5 names things differently, change ONLY the
 * constants below.
 *
 * Assumptions about M5's reservation document (agree on these with M5):
 *   status        'Confirmed' | 'Pending Payment' | 'Completed' | 'Cancelled' | 'Expired'
 *   checkIn/Out   Date (not string)
 *   rooms         [{ roomId: ObjectId, ... }]   (or a plain roomIds: ObjectId[])
 *   holdExpiresAt Date (only meaningful for 'Pending Payment')
 *   reference     string booking reference
 *   userId, hotelId  ObjectId
 */
export const HOTEL_BOOKINGS_COLLECTION = 'hotelbookings';
export const RESERVATION_STATUS = {
  PENDING: 'Pending Payment',
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
} as const;

export interface BlockingReservation {
  roomId: string;
  reference?: string;
  status: string;
  checkIn: Date;
  checkOut: Date;
}

export interface ReservationForReview {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  hotelId: Types.ObjectId;
  status: string;
  checkOut: Date;
}

@Injectable()
export class ReservationsReader {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  private get collection() {
    return this.connection.db!.collection(HOTEL_BOOKINGS_COLLECTION);
  }

  /**
   * Reservations that currently occupy the given rooms during [from, to):
   * Confirmed ones, and Pending Payment ones whose 10-minute hold has not expired.
   */
  async findBlockingReservations(roomIds: Types.ObjectId[], from: Date, to: Date): Promise<BlockingReservation[]> {
    if (roomIds.length === 0) return [];
    const docs = await this.collection
      .find({
        status: { $in: [RESERVATION_STATUS.CONFIRMED, RESERVATION_STATUS.PENDING] },
        checkIn: { $lt: to },
        checkOut: { $gt: from },
        $or: [{ 'rooms.roomId': { $in: roomIds } }, { roomIds: { $in: roomIds } }],
      })
      .toArray();

    const wanted = new Set(roomIds.map(String));
    const now = new Date();
    const result: BlockingReservation[] = [];
    for (const doc of docs) {
      if (doc.status === RESERVATION_STATUS.PENDING && doc.holdExpiresAt && new Date(doc.holdExpiresAt) <= now) {
        continue; // the hold expired: those rooms are free again
      }
      const ids = new Set<string>([
        ...(Array.isArray(doc.rooms) ? doc.rooms.map((r: { roomId: unknown }) => String(r.roomId)) : []),
        ...(Array.isArray(doc.roomIds) ? doc.roomIds.map((r: unknown) => String(r)) : []),
      ]);
      for (const id of ids) {
        if (wanted.has(id)) {
          result.push({ roomId: id, reference: doc.reference, status: doc.status, checkIn: doc.checkIn, checkOut: doc.checkOut });
        }
      }
    }
    return result;
  }

  async findBlockingRoomIds(roomIds: Types.ObjectId[], from: Date, to: Date): Promise<Set<string>> {
    const reservations = await this.findBlockingReservations(roomIds, from, to);
    return new Set(reservations.map((r) => r.roomId));
  }

  /** True if the room was ever part of a real reservation (used to allow deleting only never-reserved rooms). */
  async hasEverBeenReserved(roomId: Types.ObjectId): Promise<boolean> {
    const count = await this.collection.countDocuments({
      status: { $ne: RESERVATION_STATUS.EXPIRED },
      $or: [{ 'rooms.roomId': roomId }, { roomIds: roomId }],
    });
    return count > 0;
  }

  async findReservationForReview(id: Types.ObjectId): Promise<ReservationForReview | null> {
    const doc = await this.collection.findOne({ _id: id });
    return doc ? (doc as unknown as ReservationForReview) : null;
  }
}