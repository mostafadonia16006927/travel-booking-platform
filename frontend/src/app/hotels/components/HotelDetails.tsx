'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  getAvailableRooms,
  getErrorMessage,
  getErrorStatus,
  getHotel,
  getHotelReviews,
} from '../lib/hotels-api';
import type { AvailableRoom, HotelDetails as HotelDetailsData, ReviewsPage } from '../lib/types';
import RoomSelector from './RoomSelector';

const BOOKING_PATH = '/hotels';

function todayLocal() {
  return new Date().toLocaleDateString('en-CA');
}
function nightsBetween(checkIn: string, checkOut: string) {
  const ms = new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime();
  return Math.round(ms / 86_400_000);
}

export default function HotelDetails() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkIn = searchParams.get('checkIn') ?? '';
  const checkOut = searchParams.get('checkOut') ?? '';
  const guests = Math.max(1, Number(searchParams.get('guests') ?? 1) || 1);

  const [hotel, setHotel] = useState<HotelDetailsData | null>(null);
  const [hotelError, setHotelError] = useState('');
  const [hotelLoading, setHotelLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  const [rooms, setRooms] = useState<AvailableRoom[] | null>(null);
  const [roomsError, setRoomsError] = useState('');
  const [roomsLoading, setRoomsLoading] = useState(false);

  const [reviews, setReviews] = useState<ReviewsPage | null>(null);
  const [reviewPage, setReviewPage] = useState(1);

  const [formCheckIn, setFormCheckIn] = useState(checkIn);
  const [formCheckOut, setFormCheckOut] = useState(checkOut);
  const [formGuests, setFormGuests] = useState(String(guests));
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const fetchHotel = async () => {
      let cancelled = false;
      setHotelLoading(true);
      try {
        const data = await getHotel(id);
        if (!cancelled) {
          setHotel(data);
          setHotelError('');
        }
      } catch (err) {
        if (!cancelled) {
          setHotelError(getErrorStatus(err) === 404 ? 'This hotel was not found.' : getErrorMessage(err));
        }
      } finally {
        if (!cancelled) setHotelLoading(false);
      }
      return () => { cancelled = true; };
    };
    void fetchHotel();
  }, [id]);

  useEffect(() => {
    const fetchRooms = async () => {
      if (!checkIn || !checkOut) {
        setRooms(null);
        setRoomsError('');
        return;
      }
      let cancelled = false;
      setRoomsLoading(true);
      setRoomsError('');
      try {
        const data = await getAvailableRooms(id, checkIn, checkOut);
        if (!cancelled) setRooms(data);
      } catch (err) {
        if (!cancelled) {
          setRooms(null);
          setRoomsError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) setRoomsLoading(false);
      }
      return () => { cancelled = true; };
    };
    void fetchRooms();
  }, [id, checkIn, checkOut]);

  useEffect(() => {
    const fetchReviews = async () => {
      let cancelled = false;
      try {
        const data = await getHotelReviews(id, reviewPage);
        if (!cancelled) setReviews(data);
      } catch {
        if (!cancelled) setReviews(null);
      }
      return () => { cancelled = true; };
    };
    void fetchReviews();
  }, [id, reviewPage]);

  function handleDates(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!formCheckIn || !formCheckOut) return setFormError('Choose your check-in and check-out dates.');
    if (formCheckIn < todayLocal()) return setFormError('Check-in cannot be in the past.');
    if (formCheckOut <= formCheckIn) return setFormError('Check-out must be after check-in.');
    const next = new URLSearchParams({ checkIn: formCheckIn, checkOut: formCheckOut, guests: formGuests || '1' });
    router.replace(`/hotels/${id}?${next.toString()}`);
  }

  function handleContinue(selected: AvailableRoom[]) {
    const next = new URLSearchParams({
      hotelId: id,
      rooms: selected.map((room) => room.id).join(','),
      checkIn,
      checkOut,
      guests: String(guests),
    });
    router.push(`/hotels/${id}/book?${next.toString()}`);
  }

  if (hotelLoading) return <div className="p-12 text-center text-slate-500">Loading hotel...</div>;
  if (hotelError || !hotel) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center">
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200">{hotelError || 'Hotel not found.'}</div>
        <button type="button" className="mt-4 text-teal-600 font-semibold hover:underline" onClick={() => router.push('/hotels')}>
          Back to search
        </button>
      </div>
    );
  }

  const photos = hotel.photos ?? [];
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const tiers = [...(hotel.policy?.cancellationTiers ?? [])].sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button type="button" className="mb-6 text-sm font-semibold text-slate-500 hover:text-teal-600" onClick={() => router.back()}>
        ← Back to search
      </button>

      <h1 className="text-4xl font-extrabold text-slate-900 mb-2">{hotel.name}</h1>
      <p className="text-lg text-slate-600 mb-8">
        <span className="text-amber-500 font-bold">{'★'.repeat(hotel.starClass)}</span> · {hotel.address}, {hotel.city}, {hotel.country} ·{' '}
        {hotel.ratingsCount > 0 ? `Rating ${hotel.averageRating.toFixed(1)} / 5 (${hotel.ratingsCount})` : 'No ratings yet'}
      </p>

      {photos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-8 rounded-2xl overflow-hidden h-[400px]">
          <img src={photos[activePhoto] ?? photos[0]} alt={hotel.name} className="md:col-span-3 w-full h-full object-cover" />
          <div className="hidden md:flex flex-col gap-2 overflow-y-auto">
            {photos.map((photo, index) => (
              <img
                key={photo + index}
                src={photo}
                alt={`${hotel.name} ${index + 1}`}
                className={`w-full h-24 object-cover cursor-pointer border-2 transition ${index === activePhoto ? 'border-teal-500' : 'border-transparent hover:border-teal-300'}`}
                onClick={() => setActivePhoto(index)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full h-64 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mb-8 border border-slate-200">
          No photos available
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">About this hotel</h2>
            <p className="text-slate-600 leading-relaxed">{hotel.description || 'No description has been added yet.'}</p>
            {hotel.amenities?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6">
                {hotel.amenities.map((amenity) => (
                  <span key={amenity} className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-semibold">{amenity}</span>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Rooms and prices</h2>
            <form className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8" onSubmit={handleDates} noValidate>
              <label className="text-sm font-semibold text-slate-700">Check-in
                <input type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none" value={formCheckIn} min={todayLocal()} onChange={(e) => setFormCheckIn(e.target.value)} />
              </label>
              <label className="text-sm font-semibold text-slate-700">Check-out
                <input type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none" value={formCheckOut} min={formCheckIn || todayLocal()} onChange={(e) => setFormCheckOut(e.target.value)} />
              </label>
              <label className="text-sm font-semibold text-slate-700">Guests
                <input type="number" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none" min={1} value={formGuests} onChange={(e) => setFormGuests(e.target.value)} />
              </label>
              <div className="flex items-end">
                <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700 transition">Check availability</button>
              </div>
            </form>
            {formError && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">{formError}</div>}

            {!checkIn || !checkOut ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                Choose your dates to see which rooms are available and what they cost.
              </div>
            ) : roomsLoading ? (
              <div className="p-8 text-center text-slate-500">Checking availability...</div>
            ) : roomsError ? (
              <div className="rounded-lg bg-red-50 p-4 text-red-700 border border-red-200">{roomsError}</div>
            ) : rooms ? (
              <RoomSelector key={`${checkIn}-${checkOut}`} rooms={rooms} guests={guests} nights={nights} onContinue={handleContinue} />
            ) : null}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-slate-900">Guest reviews</h2>
              <Link href={`/hotels/${id}/reviews`} className="text-sm font-semibold text-teal-600 hover:underline">
                View all reviews & write one
              </Link>
            </div>
            {!reviews || reviews.data.length === 0 ? (
              <p className="text-slate-500">There are no reviews yet.</p>
            ) : (
              <>
                <div className="space-y-6">
                  {reviews.data.map((review) => (
                    <div key={review._id} className="border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-amber-500">{'★'.repeat(review.rating)}</span>
                        <span className="text-sm text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</span>
                      </div>
                      {review.comment && <p className="text-slate-700">{review.comment}</p>}
                    </div>
                  ))}
                </div>
                {reviews.meta.totalPages > 1 && (
                  <div className="flex justify-center gap-4 mt-6">
                    <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50" disabled={reviewPage <= 1} onClick={() => setReviewPage(reviewPage - 1)}>Previous</button>
                    <span className="text-sm py-2 text-slate-600">Page {reviews.meta.page} of {reviews.meta.totalPages}</span>
                    <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50" disabled={reviewPage >= reviews.meta.totalPages} onClick={() => setReviewPage(reviewPage + 1)}>Next</button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <aside>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-24">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Hotel policies</h2>
            <div className="space-y-4 text-sm text-slate-700">
              <p><strong className="text-slate-900">Check-in:</strong> from {hotel.policy?.checkInTime ?? '14:00'}</p>
              <p><strong className="text-slate-900">Check-out:</strong> until {hotel.policy?.checkOutTime ?? '12:00'}</p>
              <div className="pt-4 border-t border-slate-100">
                <p className="font-bold text-slate-900 mb-2">Cancellation and refunds</p>
                {tiers.length === 0 ? (
                  <p className="text-slate-500">No refund is given for cancellations.</p>
                ) : (
                  <ul className="space-y-2">
                    {tiers.map((tier) => (
                      <li key={tier.daysBeforeCheckIn} className="flex justify-between">
                        <span>{tier.daysBeforeCheckIn} days before</span>
                        <span className="font-semibold text-teal-600">{tier.refundPercent}% refund</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}