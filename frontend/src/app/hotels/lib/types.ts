/** Shapes of the data returned by the backend /hotels/* endpoints. */

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

/** One row of GET /hotels/search */
export interface HotelSummary {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  description: string;
  photos: string[];
  starClass: number;
  amenities: string[];
  averageRating: number;
  ratingsCount: number;
  cheapestPricePerNight: number;
  nights: number;
  availableRoomsCount: number;
}

export interface CancellationTier {
  daysBeforeCheckIn: number;
  refundPercent: number;
}

export interface HotelPolicy {
  checkInTime: string;
  checkOutTime: string;
  cancellationTiers: CancellationTier[];
}

/** GET /hotels/:id */
export interface HotelDetails {
  _id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  description: string;
  photos: string[];
  starClass: number;
  amenities: string[];
  isActive: boolean;
  averageRating: number;
  ratingsCount: number;
  policy: HotelPolicy;
}

/** One row of GET /hotels/:id/rooms/available */
export interface AvailableRoom {
  id: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  nights: number;
  totalStayPrice: number;
}

export interface Review {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewsPage extends Paginated<Review> {
  averageRating: number;
  ratingsCount: number;
}

/** Admin: one row of GET /hotels */
export interface AdminHotel {
  _id: string;
  name: string;
  city: string;
  country: string;
  starClass: number;
  isActive: boolean;
  averageRating: number;
  ratingsCount: number;
}

/** Admin: one row of GET /hotels/:id/rooms */
export interface AdminRoom {
  _id: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  isActive: boolean;
}

export interface RoomStatus {
  roomId: string;
  name: string;
  type: string;
  isActive: boolean;
  status: 'Booked' | 'Blocked' | 'Available' | 'Not Offered';
  bookedReferences: (string | undefined)[];
}

export type AvailabilityAction = 'ADD' | 'BLOCK' | 'UNBLOCK' | 'REMOVE_AVAILABLE';
