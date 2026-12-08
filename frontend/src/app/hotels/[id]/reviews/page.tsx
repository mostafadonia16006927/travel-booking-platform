'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import ReviewForm from '../../components/ReviewForm';
import ReviewList, { type ReviewItem } from '../../components/ReviewList';

type ReviewsResponse = {
  averageRating: number;
  ratingsCount: number;
  data: ReviewItem[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
};
type Booking = {
  _id: string;
  hotelId: string | { _id?: string };
  status: string;
  checkOut?: string;
};
type BookingGroups = {
  upcoming?: Booking[];
  past?: Booking[];
  cancelled?: Booking[];
  pendingPayment?: Booking[];
};
function objectId(value: string | { _id?: string }) {
  return typeof value === 'string' ? value : value?._id || '';
}
function isReviewableBooking(booking: Booking) {
  if (booking.status === 'Completed') return true;
  if (booking.status !== 'Confirmed' || !booking.checkOut) return false;
  const checkout = new Date(booking.checkOut);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return checkout < today;
}
function errorMessage(error: unknown) {
  const e = error as { response?: { data?: { message?: string | string[] } }; message?: string };
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(', ') : m || e?.message || 'Something went wrong.';
}

export default function HotelReviewsPage() {
  const params = useParams<{ id: string }>();
  const hotelId = params.id;
  const { user, isLoading: authLoading } = useAuth();
  const [hotelName, setHotelName] = useState('Hotel');
  const [result, setResult] = useState<ReviewsResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedBooking, setSelectedBooking] = useState('');
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadReviews = useCallback(async (nextPage = page) => {
    const response = await api.get(`/hotels/${hotelId}/reviews`, { params: { page: nextPage } });
    const body = response.data?.data ?? response.data;
    setResult(body as ReviewsResponse);
  }, [hotelId, page]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requests: Promise<unknown>[] = [
        api.get(`/hotels/${hotelId}`),
        api.get(`/hotels/${hotelId}/reviews`, { params: { page } }),
      ];
      if (user) requests.push(api.get('/hotel-bookings'));
      const responses = await Promise.all(requests);
      const hotelBody = (responses[0] as { data: any }).data;
      const reviewBody = (responses[1] as { data: any }).data;
      const hotel = hotelBody?.data ?? hotelBody;
      // The reviews endpoint itself returns { data: Review[], meta, averageRating, ratingsCount }.
      // Only unwrap an outer { data: ... } envelope when the inner value is another page object.
      const reviewData = reviewBody?.meta && Array.isArray(reviewBody?.data)
        ? reviewBody
        : reviewBody?.data ?? reviewBody;
      setHotelName(hotel?.name || 'Hotel');
      setResult(reviewData as ReviewsResponse);
      if (user) {
        const bookingBody = (responses[2] as { data: any }).data;
        const groups = (bookingBody?.data ?? bookingBody) as BookingGroups;
        setBookings([...(groups?.past || []), ...(groups?.upcoming || [])].filter(
          (booking) => objectId(booking.hotelId) === hotelId && isReviewableBooking(booking),
        ));
      } else {
        setBookings([]);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [hotelId, page, user]);

  useEffect(() => {
    if (!authLoading) loadPage();
  }, [authLoading, loadPage]);

  const reviews = result?.data || [];
  const ownReviews = reviews.filter((review) => {
    const id = typeof review.userId === 'string' ? review.userId : review.userId?._id;
    return Boolean(user?._id && id === user._id);
  });
  const reviewedBookingIds = new Set(reviews.map((review) => (
    typeof review.bookingId === 'string' ? review.bookingId : review.bookingId?._id
  )).filter(Boolean));
  const eligibleBookings = bookings.filter((booking) => !reviewedBookingIds.has(booking._id));

  async function createReview(values: { rating: number; comment: string }) {
    if (!selectedBooking) throw new Error('Choose a completed reservation first.');
    await api.post(`/hotel-bookings/${selectedBooking}/review`, values);
    setSelectedBooking('');
    setNotice('Your review was submitted.');
    setPage(1);
    await loadPage();
  }

  async function updateReview(values: { rating: number; comment: string }) {
    if (!editing) return;
    await api.patch(`/reviews/${editing._id}`, values);
    setEditing(null);
    setNotice('Your review was updated.');
    await loadPage();
  }

  async function deleteReview(review: ReviewItem) {
    if (!window.confirm('Are you sure you want to delete your review?')) return;
    setDeletingId(review._id);
    setError('');
    try {
      await api.delete(`/reviews/${review._id}`);
      setNotice('Your review was deleted.');
      await loadPage();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <p className="text-sm font-medium text-blue-700">Guest feedback</p>
        <h1 className="mt-1 text-3xl font-bold text-gray-900">{hotelName} reviews</h1>
        {result && (
          <p className="mt-2 text-gray-600">
            <strong>{Number(result.averageRating || 0).toFixed(1)} / 5</strong>
            {' · '}{result.ratingsCount || 0} rating(s)
          </p>
        )}
      </div>

      {notice && <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {user && (
        <section className="mb-8 space-y-4">
          {editing ? (
            <ReviewForm
              initialRating={editing.rating}
              initialComment={editing.comment || ''}
              submitLabel="Save changes"
              onSubmit={updateReview}
              onCancel={() => setEditing(null)}
            />
          ) : eligibleBookings.length > 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">Write a review</h2>
              <p className="mt-1 text-sm text-gray-600">You can review a reservation after the stay is completed. Only one review is allowed per reservation.</p>
              <label className="mt-4 block text-sm font-medium text-gray-700">
                Completed reservation
                <select
                  value={selectedBooking}
                  onChange={(e) => setSelectedBooking(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 p-2.5"
                >
                  <option value="">Select a reservation</option>
                  {eligibleBookings.map((booking) => (
                    <option key={booking._id} value={booking._id}>
                      Reservation {booking._id}
                    </option>
                  ))}
                </select>
              </label>
              {selectedBooking && <div className="mt-4"><ReviewForm onSubmit={createReview} /></div>}
            </div>
          ) : (
            <p className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
              No eligible completed reservation is available for reviewing this hotel. If you have just checked out, refresh after your reservation is marked completed.
            </p>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold text-gray-900">Guest reviews</h2>
        {loading ? (
          <p className="text-gray-600">Loading reviews...</p>
        ) : (
          <>
            <ReviewList
              reviews={reviews}
              currentUserId={user?._id}
              onEdit={setEditing}
              onDelete={deleteReview}
              deletingId={deletingId}
            />
            {result && result.meta.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">Page {result.meta.page} of {result.meta.totalPages}</span>
                <button
                  type="button"
                  disabled={page >= result.meta.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
