/**
 * All backend calls used by the hotels pages live in this ONE file.
 *
 * >>> If your project keeps the shared `api` object somewhere else, change ONLY
 * >>> the next line (for example: import { api } from '@/lib/api';)
 */
import { api } from '@/api/axios';

import type {
  AdminHotel,
  AdminRoom,
  AvailabilityAction,
  AvailableRoom,
  HotelDetails,
  HotelSummary,
  Paginated,
  ReviewsPage,
  RoomStatus,
} from './types';

/** Works whether `api` returns an axios response ({ data }) or the response body itself. */
function unwrap<T>(res: unknown): T {
  const r = res as { data?: unknown; status?: unknown; config?: unknown } | null;
  if (r && typeof r === 'object' && typeof r.status === 'number' && 'config' in r) {
    return r.data as T;
  }
  return res as T;
}

/** Turns any thrown error into a readable sentence (the backend sends { message } or { message: [...] }). */
export function getErrorMessage(err: unknown): string {
  const e = err as { response?: { data?: { message?: string | string[] } }; message?: string };
  const m = e?.response?.data?.message;
  if (Array.isArray(m)) return m.join(', ');
  if (typeof m === 'string') return m;
  return e?.message ?? 'Something went wrong';
}

/** HTTP status of a failed request (404, 403, ...), if there is one. */
export function getErrorStatus(err: unknown): number | undefined {
  return (err as { response?: { status?: number } })?.response?.status;
}

/** Removes empty values so they are not sent as ?minPrice= */
function clean(params: Record<string, string | number | undefined>) {
  const out: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') out[key] = value;
  }
  return out;
}

// ---------------------------------------------------------------- public pages

export interface SearchParams {
  city?: string;
  country?: string;
  checkIn: string;
  checkOut: string;
  guests?: number;
  rooms?: number;
  minPrice?: string;
  maxPrice?: string;
  minRating?: string;
  sortBy?: string;
  order?: string;
  page?: number;
}

export async function searchHotels(params: SearchParams) {
  const res = await api.get('/hotels/search', { params: clean({ ...params }) });
  return unwrap<Paginated<HotelSummary>>(res);
}

export async function getHotel(id: string) {
  const res = await api.get(`/hotels/${id}`);
  return unwrap<HotelDetails>(res);
}

export async function getAvailableRooms(id: string, checkIn: string, checkOut: string) {
  const res = await api.get(`/hotels/${id}/rooms/available`, { params: { checkIn, checkOut } });
  return unwrap<AvailableRoom[]>(res);
}

export async function getHotelReviews(id: string, page = 1) {
  const res = await api.get(`/hotels/${id}/reviews`, { params: { page } });
  return unwrap<ReviewsPage>(res);
}

// ----------------------------------------------------------------- admin page

export async function listAllHotels(page = 1) {
  const res = await api.get('/hotels', { params: { page } });
  return unwrap<Paginated<AdminHotel>>(res);
}

export interface NewHotelBody {
  name: string;
  address: string;
  city: string;
  country: string;
  description?: string;
  starClass: number;
  amenities?: string[];
  photos?: string[];
}

export async function createHotel(body: NewHotelBody) {
  const res = await api.post('/hotels', body);
  return unwrap<AdminHotel>(res);
}

export async function listRooms(hotelId: string) {
  const res = await api.get(`/hotels/${hotelId}/rooms`);
  return unwrap<AdminRoom[]>(res);
}

export interface NewRoomBody {
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
}

export async function createRoom(hotelId: string, body: NewRoomBody) {
  const res = await api.post(`/hotels/${hotelId}/rooms`, body);
  return unwrap<AdminRoom>(res);
}

export async function setRoomActive(hotelId: string, roomId: string, isActive: boolean) {
  const res = await api.patch(`/hotels/${hotelId}/rooms/${roomId}`, { isActive });
  return unwrap<AdminRoom>(res);
}

export async function deleteRoom(hotelId: string, roomId: string) {
  const res = await api.delete(`/hotels/${hotelId}/rooms/${roomId}`);
  return unwrap<{ message: string }>(res);
}

/** ADD = new bookable range. The other actions block/unblock dates or remove a bookable range. */
export async function changeAvailability(
  hotelId: string,
  roomId: string,
  action: AvailabilityAction,
  startDate: string,
  endDate: string,
) {
  const url = `/hotels/${hotelId}/rooms/${roomId}/availability`;
  const res =
    action === 'ADD'
      ? await api.post(url, { startDate, endDate })
      : await api.patch(url, { operation: action, startDate, endDate });
  return unwrap<unknown>(res);
}

export async function getRoomStatuses(hotelId: string, from: string, to: string) {
  const res = await api.get(`/hotels/${hotelId}/availability`, { params: { from, to } });
  return unwrap<RoomStatus[]>(res);
}
