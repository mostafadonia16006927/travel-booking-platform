
'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import ReviewForm from '@/app/hotels/components/ReviewForm';
import ReviewList, {
  type ReviewItem,
} from '@/app/hotels/components/ReviewList';

type Hotel = {
  _id: string;
  name: string;
  averageRating?: number;
  ratingsCount?: number;
};

type Booking = {
  _id: string;
  hotelId?: string | { _id?: string };
  checkOut: string;
  status: string;
};

type BookingGroups = {
  upcoming?: Booking[];
  past?: Booking[];
  cancelled?: Booking[];
  pendingPayment?: Booking[];
};

type ReviewsResponse = {
  averageRating?: number;
  ratingsCount?: number;
  data?: ReviewItem[];
  meta?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: {
      data?: {
        message?: string | string[];
      };
    };
    message?: string;
  };

  const message = err?.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return (
    message ||
    err?.message ||
    'Something went wrong. Please try again.'
  );
}

function getId(value: unknown): string {
  if (typeof value === 'string') return value;

  if (value && typeof value === 'object') {
    const object = value as {
      _id?: string;
      id?: string;
      sub?: string;
    };

    return object._id || object.id || object.sub || '';
  }

  return '';
}

function getHotelId(booking: Booking): string {
  return getId(booking.hotelId);
}

function canReviewBooking(booking: Booking): boolean {
  const status = booking.status?.toLowerCase();

  if (status === 'completed') {
    return true;
  }

  if (status !== 'confirmed' || !booking.checkOut) {
    return false;
  }

  const checkout = new Date(booking.checkOut);

  if (Number.isNaN(checkout.getTime())) {
    return false;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  checkout.setUTCHours(0, 0, 0, 0);

  return checkout.getTime() < today.getTime();
}

function HotelReviewsContent() {
  const params = useParams<{ id: string }>();
  const hotelId = params.id;

  const { user, isLoading: authLoading } = useAuth();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const [averageRating, setAverageRating] = useState(0);
  const [ratingsCount, setRatingsCount] = useState(0);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [editingReview, setEditingReview] =
    useState<ReviewItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState('');

  const currentUserId = getId(user);

  const loadReviews = useCallback(async () => {
    try {
      const response = await api.get(
        `/hotels/${hotelId}/reviews`,
        {
          params: { page },
        },
      );

      const raw = response.data?.data ?? response.data;

      const result: ReviewsResponse =
        raw && !Array.isArray(raw) ? raw : {};

      const reviewData = Array.isArray(result.data)
        ? result.data
        : Array.isArray(raw)
          ? raw
          : [];

      setReviews(reviewData);
      setAverageRating(Number(result.averageRating ?? 0));
      setRatingsCount(Number(result.ratingsCount ?? 0));
      setTotalPages(
        Math.max(1, Number(result.meta?.totalPages ?? 1)),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [hotelId, page]);

  // Load hotel details.
  useEffect(() => {
    let active = true;

    async function loadHotel() {
      try {
        const response = await api.get(`/hotels/${hotelId}`);

        if (active) {
          setHotel(response.data?.data ?? response.data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (hotelId) {
      loadHotel();
    }

    return () => {
      active = false;
    };
  }, [hotelId]);

  // Load reviews whenever the hotel or page changes.
  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // Load the current user's bookings to determine review eligibility.
  useEffect(() => {
    let active = true;

    async function loadBookings() {
      if (!user) {
        setBookings([]);
        return;
      }

      setBookingsLoading(true);

      try {
        const response = await api.get('/hotel-bookings');
        const raw = response.data?.data ?? response.data;

        const groups: BookingGroups =
          raw && typeof raw === 'object' ? raw : {};

        const allBookings = [
          ...(groups.upcoming ?? []),
          ...(groups.past ?? []),
          ...(groups.cancelled ?? []),
          ...(groups.pendingPayment ?? []),
        ];

        const uniqueBookings = Array.from(
          new Map(
            allBookings.map((booking) => [
              booking._id,
              booking,
            ]),
          ).values(),
        );

        if (active) {
          setBookings(
            uniqueBookings.filter(
              (booking) => getHotelId(booking) === hotelId,
            ),
          );
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setBookingsLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      active = false;
    };
  }, [hotelId, user]);

  const reviewedBookingIds = new Set(
    reviews
      .map((review) => getId(review.bookingId))
      .filter(Boolean),
  );

  const eligibleBookings = bookings.filter(
    (booking) =>
      canReviewBooking(booking) &&
      !reviewedBookingIds.has(booking._id),
  );

  async function handleCreateReview(data: {
    rating: number;
    comment: string;
  }) {
    if (!selectedBookingId) {
      setError('Please select a completed booking first.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.post(
        `/hotel-bookings/${selectedBookingId}/review`,
        {
          rating: data.rating,
          comment: data.comment,
        },
      );

      setSelectedBookingId('');
      setPage(1);
      setEditingReview(null);

      await loadReviews();

      // Reload bookings because the reservation now has a review.
      const response = await api.get('/hotel-bookings');
      const raw = response.data?.data ?? response.data;
      const groups: BookingGroups = raw ?? {};

      const allBookings = [
        ...(groups.upcoming ?? []),
        ...(groups.past ?? []),
        ...(groups.cancelled ?? []),
        ...(groups.pendingPayment ?? []),
      ];

      setBookings(
        allBookings.filter(
          (booking) => getHotelId(booking) === hotelId,
        ),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateReview(data: {
    rating: number;
    comment: string;
  }) {
    if (!editingReview) return;

    setSaving(true);
    setError('');

    try {
      await api.patch(`/reviews/${editingReview._id}`, {
        rating: data.rating,
        comment: data.comment,
      });

      setEditingReview(null);
      await loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this review?',
    );

    if (!confirmed) return;

    setDeletingId(reviewId);
    setError('');

    try {
      await api.delete(`/reviews/${reviewId}`);
      await loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  if (loading || authLoading) {
    return (
      <main className="mx-auto max-w-5xl p-6 text-gray-600">
        Loading hotel reviews...
      </main>
    );
  }

  if (!hotel) {
    return (
      <main className="mx-auto max-w-5xl p-6">
        <p className="text-red-700">
          Could not find this hotel.
        </p>
        {error && <p className="mt-2 text-sm">{error}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8">
        <p className="text-sm font-medium text-blue-700">
          Guest feedback
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900">
          Reviews for {hotel.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-lg font-semibold text-gray-900">
            {averageRating.toFixed(1)} / 5
          </span>

          <span className="text-yellow-500">
            {'★'.repeat(
              Math.max(0, Math.min(5, Math.round(averageRating))),
            )}
            {'☆'.repeat(
              5 - Math.max(0, Math.min(5, Math.round(averageRating))),
            )}
          </span>

          <span className="text-sm text-gray-600">
            {ratingsCount} review(s)
          </span>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {user && (
        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">
            {editingReview ? 'Edit your review' : 'Write a review'}
          </h2>

          {editingReview ? (
            <ReviewForm
              key={editingReview._id}
              initialRating={editingReview.rating}
              initialComment={editingReview.comment ?? ''}
              submitLabel="Save changes"
              saving={saving}
              onSubmit={handleUpdateReview}
              onCancel={() => setEditingReview(null)}
            />
          ) : (
            <>
              {bookingsLoading ? (
                <p className="mt-3 text-sm text-gray-600">
                  Checking your completed bookings...
                </p>
              ) : eligibleBookings.length > 0 ? (
                <>
                  <label className="mt-4 block text-sm font-medium text-gray-700">
                    Select the booking you want to review
                    <select
                      value={selectedBookingId}
                      onChange={(event) =>
                        setSelectedBookingId(event.target.value)
                      }
                      className="mt-2 block w-full rounded-lg border border-gray-300 p-3"
                    >
                      <option value="">
                        Choose a completed booking
                      </option>

                      {eligibleBookings.map((booking) => (
                        <option
                          key={booking._id}
                          value={booking._id}
                        >
                          Booking {booking._id} — Checkout:{' '}
                          {new Date(
                            booking.checkOut,
                          ).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </label>

                  <ReviewForm
                    key={selectedBookingId || 'new-review'}
                    saving={saving}
                    onSubmit={handleCreateReview}
                    disabled={!selectedBookingId}
                    submitLabel="Submit review"
                  />
                </>
              ) : (
                <p className="mt-3 text-sm text-gray-600">
                  You need a completed stay before you can review
                  this hotel. You can review a confirmed booking
                  after its checkout date has passed.
                </p>
              )}
            </>
          )}
        </section>
      )}

      {!user && (
        <p className="mb-8 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
          Sign in to review this hotel or manage your reviews.
        </p>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          Guest reviews
        </h2>

        <ReviewList
          reviews={reviews}
          currentUserId={currentUserId}
          onEdit={setEditingReview}
          onDelete={handleDeleteReview}
          deletingId={deletingId}
        />

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default function HotelReviewsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl p-6 text-gray-600">
          Loading hotel reviews...
        </main>
      }
    >
      <HotelReviewsContent />
    </Suspense>
  );
}
