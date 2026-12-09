'use client';

import { FormEvent, useEffect, useState } from 'react';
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
import styles from './hotels.module.css';

/**
 * Where "Continue to booking" sends the guest. This page belongs to the member who builds
 * hotel bookings: ask them for the real path and change this one line if it differs.
 */
const BOOKING_PATH = '/hotel-bookings/new';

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

  // ---- hotel
  const [hotel, setHotel] = useState<HotelDetailsData | null>(null);
  const [hotelError, setHotelError] = useState('');
  const [hotelLoading, setHotelLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  // ---- rooms
  const [rooms, setRooms] = useState<AvailableRoom[] | null>(null);
  const [roomsError, setRoomsError] = useState('');
  const [roomsLoading, setRoomsLoading] = useState(false);

  // ---- reviews
  const [reviews, setReviews] = useState<ReviewsPage | null>(null);
  const [reviewPage, setReviewPage] = useState(1);

  // ---- date form
  const [formCheckIn, setFormCheckIn] = useState(checkIn);
  const [formCheckOut, setFormCheckOut] = useState(checkOut);
  const [formGuests, setFormGuests] = useState(String(guests));
  const [formError, setFormError] = useState('');

  // Load the hotel once.
  useEffect(() => {
    let cancelled = false;
    setHotelLoading(true);
    getHotel(id)
      .then((data) => {
        if (cancelled) return;
        setHotel(data);
        setHotelError('');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setHotelError(getErrorStatus(err) === 404 ? 'This hotel was not found or is no longer available.' : getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setHotelLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Load the free rooms whenever the dates in the URL change.
  useEffect(() => {
    if (!checkIn || !checkOut) {
      setRooms(null);
      setRoomsError('');
      return;
    }
    let cancelled = false;
    setRoomsLoading(true);
    setRoomsError('');
    getAvailableRooms(id, checkIn, checkOut)
      .then((data) => {
        if (!cancelled) setRooms(data);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRooms(null);
        setRoomsError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setRoomsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, checkIn, checkOut]);

  // Load reviews (10 per page).
  useEffect(() => {
    let cancelled = false;
    getHotelReviews(id, reviewPage)
      .then((data) => {
        if (!cancelled) setReviews(data);
      })
      .catch(() => {
        if (!cancelled) setReviews(null);
      });
    return () => {
      cancelled = true;
    };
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
    router.push(`${BOOKING_PATH}?${next.toString()}`);
  }

  if (hotelLoading) return <div className={styles.page}><div className={styles.empty}>Loading hotel&hellip;</div></div>;
  if (hotelError || !hotel) {
    return (
      <div className={styles.page}>
        <div className={`${styles.notice} ${styles.noticeError}`}>{hotelError || 'Hotel not found.'}</div>
        <button type="button" className={styles.button} onClick={() => router.push('/hotels')}>
          Back to search
        </button>
      </div>
    );
  }

  const photos = hotel.photos ?? [];
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const tiers = [...(hotel.policy?.cancellationTiers ?? [])].sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn);

  return (
    <div className={styles.page}>
      <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} onClick={() => router.back()}>
        &larr; Back
      </button>

      <h1 className={styles.title} style={{ marginTop: 12 }}>{hotel.name}</h1>
      <p className={styles.subtitle}>
        <span className={styles.stars}>{'★'.repeat(hotel.starClass)}</span> &middot; {hotel.address}, {hotel.city},{' '}
        {hotel.country} &middot;{' '}
        {hotel.ratingsCount > 0
          ? `Rating ${hotel.averageRating.toFixed(1)} / 5 (${hotel.ratingsCount})`
          : 'No ratings yet'}
      </p>

      {/* ---------------------------------------------------------------- photos */}
      {photos.length > 0 ? (
        <div className={styles.gallery}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[activePhoto] ?? photos[0]} alt={hotel.name} className={styles.galleryMain} />
          <div className={styles.thumbs}>
            {photos.map((photo, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo + index}
                src={photo}
                alt={`${hotel.name} photo ${index + 1}`}
                className={`${styles.thumb} ${index === activePhoto ? styles.thumbActive : ''}`}
                onClick={() => setActivePhoto(index)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.cardPlaceholder} style={{ height: 240, borderRadius: 12, marginBottom: 16 }}>
          No photos available
        </div>
      )}

      <div className={styles.columns}>
        <div>
          {/* ----------------------------------------------------------- about */}
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>About this hotel</h2>
            <p>{hotel.description || 'No description has been added yet.'}</p>
            {hotel.amenities?.length > 0 && (
              <div className={styles.tags}>
                {hotel.amenities.map((amenity) => (
                  <span key={amenity} className={styles.tag}>{amenity}</span>
                ))}
              </div>
            )}
          </section>

          {/* ------------------------------------------------------------ rooms */}
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Rooms and prices</h2>
            <form className={styles.form} onSubmit={handleDates} noValidate>
              <label className={styles.field}>
                Check-in
                <input type="date" value={formCheckIn} min={todayLocal()} onChange={(e) => setFormCheckIn(e.target.value)} />
              </label>
              <label className={styles.field}>
                Check-out
                <input type="date" value={formCheckOut} min={formCheckIn || todayLocal()} onChange={(e) => setFormCheckOut(e.target.value)} />
              </label>
              <label className={styles.field}>
                Guests
                <input type="number" min={1} value={formGuests} onChange={(e) => setFormGuests(e.target.value)} />
              </label>
              <div className={styles.actions}>
                <button type="submit" className={styles.button}>Check availability</button>
              </div>
            </form>
            {formError && <div className={`${styles.notice} ${styles.noticeError}`} style={{ marginTop: 12 }}>{formError}</div>}

            <div style={{ marginTop: 16 }}>
              {!checkIn || !checkOut ? (
                <div className={`${styles.notice} ${styles.noticeInfo}`}>
                  Choose your dates to see which rooms are available and what they cost.
                </div>
              ) : roomsLoading ? (
                <div className={styles.empty}>Checking availability&hellip;</div>
              ) : roomsError ? (
                <div className={`${styles.notice} ${styles.noticeError}`}>{roomsError}</div>
              ) : rooms ? (
                <RoomSelector
                  key={`${checkIn}-${checkOut}`}
                  rooms={rooms}
                  guests={guests}
                  nights={nights}
                  onContinue={handleContinue}
                />
              ) : null}
            </div>
          </section>

          {/* ---------------------------------------------------------- reviews */}
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Guest reviews</h2>
            {!reviews || reviews.data.length === 0 ? (
              <p className={styles.muted}>There are no reviews yet.</p>
            ) : (
              <>
                {reviews.data.map((review) => (
                  <div key={review._id} className={styles.review}>
                    <div>
                      <span className={styles.stars}>{'★'.repeat(review.rating)}</span>{' '}
                      <span className={styles.muted}>{new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                    {review.comment && <p style={{ margin: '4px 0 0' }}>{review.comment}</p>}
                  </div>
                ))}
                {reviews.meta.totalPages > 1 && (
                  <div className={styles.pager}>
                    <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} disabled={reviewPage <= 1} onClick={() => setReviewPage(reviewPage - 1)}>
                      Previous
                    </button>
                    <span>Page {reviews.meta.page} of {reviews.meta.totalPages}</span>
                    <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} disabled={reviewPage >= reviews.meta.totalPages} onClick={() => setReviewPage(reviewPage + 1)}>
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* ------------------------------------------------------------ policies */}
        <aside>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Hotel policies</h2>
            <p>
              <strong>Check-in:</strong> from {hotel.policy?.checkInTime ?? '14:00'}
              <br />
              <strong>Check-out:</strong> until {hotel.policy?.checkOutTime ?? '12:00'}
            </p>
            <p><strong>Cancellation and refunds</strong></p>
            {tiers.length === 0 ? (
              <p className={styles.muted}>No refund is given for cancellations.</p>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr><th>Cancel at least</th><th>Refund</th></tr>
                </thead>
                <tbody>
                  {tiers.map((tier) => (
                    <tr key={tier.daysBeforeCheckIn}>
                      <td>{tier.daysBeforeCheckIn} {tier.daysBeforeCheckIn === 1 ? 'day' : 'days'} before check-in</td>
                      <td>{tier.refundPercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className={styles.muted} style={{ marginTop: 8 }}>
              If you cancel later than every period listed above, no refund is given.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
