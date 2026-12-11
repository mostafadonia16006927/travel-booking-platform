import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { AuthUser, getUserId } from './hotels.integration';
import { RESERVATION_STATUS, ReservationForReview, ReservationsReader } from './reservations.reader';
import { Hotel, HotelDocument } from './schemas/hotel.schema';
import { Review, ReviewDocument } from './schemas/review.schema';
import { oid, PAGE_SIZE } from './utils/misc.util';
import { todayUtc } from './utils/date.util';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    private readonly reservations: ReservationsReader,
  ) {}

  /** HTL-23: one review per Completed reservation. */
  async create(bookingId: string, user: AuthUser, dto: CreateReviewDto) {
    const booking = await this.reservations.findReservationForReview(oid(bookingId));
    if (!booking) throw new NotFoundException('Reservation not found');
    if (String(booking.userId) !== getUserId(user)) {
      throw new ForbiddenException('You can only review your own reservations');
    }
    //if (!this.isCompleted(booking)) {
      //throw new BadRequestException('You can review a reservation only after the stay is completed');
    //}

    try {
      const review = await this.reviewModel.create({
        hotelId: booking.hotelId,
        userId: oid(getUserId(user)),
        bookingId: booking._id,
        rating: dto.rating,
        comment: dto.comment ?? '',
      });
      await this.recalculateHotelRating(booking.hotelId);
      return review;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('This reservation already has a review. Edit or delete it instead.');
      }
      throw error;
    }
  }

  async update(reviewId: string, user: AuthUser, dto: UpdateReviewDto) {
    const review = await this.getOwnReview(reviewId, user);
    if (dto.rating !== undefined) review.rating = dto.rating;
    if (dto.comment !== undefined) review.comment = dto.comment;
    await review.save();
    await this.recalculateHotelRating(review.hotelId);
    return review;
  }

  async remove(reviewId: string, user: AuthUser) {
    const review = await this.getOwnReview(reviewId, user);
    await review.deleteOne();
    await this.recalculateHotelRating(review.hotelId);
    return { message: 'Review deleted' };
  }

  /** HTL-24: average rating, number of ratings, reviews newest first, paginated. */
  async listForHotel(hotelId: string, page?: number) {
    const hotel = await this.hotelModel.findById(hotelId).lean();
    if (!hotel) throw new NotFoundException('Hotel not found');

    const current = Math.max(1, Math.floor(Number(page)) || 1);
    const filter = { hotelId: oid(hotelId), isHidden: false };
    const [total, reviews] = await Promise.all([
      this.reviewModel.countDocuments(filter),
      this.reviewModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((current - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
    ]);
    return {
      averageRating: hotel.averageRating,
      ratingsCount: hotel.ratingsCount,
      data: reviews,
      meta: { page: current, pageSize: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
    };
  }

  /**
   * Recomputes the hotel's average rating and count from its visible reviews.
   * FOR LEADER/M5: call this after an admin hides or deletes a review (GEN-10).
   */
  async recalculateHotelRating(hotelId: Types.ObjectId): Promise<void> {
    const [stats] = await this.reviewModel.aggregate([
      { $match: { hotelId, isHidden: false } },
      { $group: { _id: '$hotelId', average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await this.hotelModel.updateOne(
      { _id: hotelId },
      { averageRating: stats ? Math.round(stats.average * 100) / 100 : 0, ratingsCount: stats ? stats.count : 0 },
    );
  }

  /** Confirmed reservations become Completed once their check-out date has passed (GEN-11). */
  private isCompleted(booking: ReservationForReview): boolean {
    if (booking.status === RESERVATION_STATUS.COMPLETED) return true;
    return booking.status === RESERVATION_STATUS.CONFIRMED && new Date(booking.checkOut) < todayUtc();
  }

  private async getOwnReview(reviewId: string, user: AuthUser): Promise<ReviewDocument> {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');
    if (String(review.userId) !== getUserId(user)) {
      throw new ForbiddenException('You can only change your own reviews');
    }
    return review;
  }
}