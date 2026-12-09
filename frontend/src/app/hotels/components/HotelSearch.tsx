'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getErrorMessage, searchHotels } from '../lib/hotels-api';
import type { HotelSummary, PageMeta } from '../lib/types';
import HotelCard from './HotelCard';
import styles from './hotels.module.css';

/** Today as YYYY-MM-DD in the visitor's own time zone (used to block past dates in the date pickers). */
function todayLocal() {
  return new Date().toLocaleDateString('en-CA');
}

type Status = 'idle' | 'loading' | 'error' | 'done';

export default function HotelSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ---- form state (starts from the URL so a shared link or the back button restores the search)
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [country, setCountry] = useState(searchParams.get('country') ?? '');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') ?? '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') ?? '');
  const [guests, setGuests] = useState(searchParams.get('guests') ?? '2');
  const [rooms, setRooms] = useState(searchParams.get('rooms') ?? '1');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') ?? '');
  const [sort, setSort] = useState(`${searchParams.get('sortBy') ?? 'price'}-${searchParams.get('order') ?? 'asc'}`);
  const [formError, setFormError] = useState('');

  // ---- results state
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);

  const query = searchParams.toString();

  // Run the search whenever the URL query changes (the URL is the single source of truth).
  useEffect(() => {
    const p = new URLSearchParams(query);
    const hasPlace = p.get('city') || p.get('country');
    if (!p.get('checkIn') || !p.get('checkOut') || !hasPlace) {
      setStatus('idle');
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setError('');
    searchHotels({
      city: p.get('city') ?? undefined,
      country: p.get('country') ?? undefined,
      checkIn: p.get('checkIn') ?? '',
      checkOut: p.get('checkOut') ?? '',
      guests: Number(p.get('guests') ?? 1),
      rooms: Number(p.get('rooms') ?? 1),
      minPrice: p.get('minPrice') ?? undefined,
      maxPrice: p.get('maxPrice') ?? undefined,
      minRating: p.get('minRating') ?? undefined,
      sortBy: p.get('sortBy') ?? undefined,
      order: p.get('order') ?? undefined,
      page: Number(p.get('page') ?? 1),
    })
      .then((result) => {
        if (cancelled) return;
        setHotels(result.data);
        setMeta(result.meta);
        setStatus('done');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');

    if (!city.trim() && !country.trim()) return setFormError('Enter a city or a country.');
    if (!checkIn || !checkOut) return setFormError('Choose your check-in and check-out dates.');
    if (checkIn < todayLocal()) return setFormError('Check-in cannot be in the past.');
    if (checkOut <= checkIn) return setFormError('Check-out must be after check-in.');
    if (Number(guests) < 1) return setFormError('At least 1 guest is required.');
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      return setFormError('Minimum price cannot be higher than maximum price.');
    }

    const [sortBy, order] = sort.split('-');
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (country.trim()) params.set('country', country.trim());
    params.set('checkIn', checkIn);
    params.set('checkOut', checkOut);
    params.set('guests', guests);
    params.set('rooms', rooms || '1');
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    params.set('sortBy', sortBy);
    params.set('order', order);
    router.push(`/hotels?${params.toString()}`);
  }

  function goToPage(page: number) {
    const params = new URLSearchParams(query);
    params.set('page', String(page));
    router.push(`/hotels?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // What the details page needs to know about this search.
  const cardQuery = (() => {
    const p = new URLSearchParams(query);
    const keep = new URLSearchParams();
    for (const key of ['checkIn', 'checkOut', 'guests', 'rooms']) {
      const value = p.get(key);
      if (value) keep.set(key, value);
    }
    return keep.toString();
  })();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Find your hotel</h1>
      <p className={styles.subtitle}>Search by city or country, choose your dates and see what is available.</p>

      <form className={styles.panel} onSubmit={handleSubmit} noValidate>
        <div className={styles.form}>
          <label className={styles.field}>
            City
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Cairo" />
          </label>
          <label className={styles.field}>
            Country (optional)
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Egypt" />
          </label>
          <label className={styles.field}>
            Check-in
            <input type="date" value={checkIn} min={todayLocal()} onChange={(e) => setCheckIn(e.target.value)} />
          </label>
          <label className={styles.field}>
            Check-out
            <input type="date" value={checkOut} min={checkIn || todayLocal()} onChange={(e) => setCheckOut(e.target.value)} />
          </label>
          <label className={styles.field}>
            Guests
            <input type="number" min={1} value={guests} onChange={(e) => setGuests(e.target.value)} />
          </label>
          <label className={styles.field}>
            Rooms
            <input type="number" min={1} value={rooms} onChange={(e) => setRooms(e.target.value)} />
          </label>
          <label className={styles.field}>
            Min price / night
            <input type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
          </label>
          <label className={styles.field}>
            Max price / night
            <input type="number" min={0} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          </label>
          <label className={styles.field}>
            Minimum rating
            <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
              <option value="">Any</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
              <option value="4">4+</option>
              <option value="5">5</option>
            </select>
          </label>
          <label className={styles.field}>
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating-desc">Rating: high to low</option>
              <option value="rating-asc">Rating: low to high</option>
            </select>
          </label>
          <div className={styles.actions}>
            <button type="submit" className={styles.button}>
              Search hotels
            </button>
          </div>
        </div>
        {formError && <div className={`${styles.notice} ${styles.noticeError}`} style={{ marginTop: 12, marginBottom: 0 }}>{formError}</div>}
      </form>

      {status === 'idle' && (
        <div className={styles.empty}>Enter a destination and your dates to see available hotels.</div>
      )}
      {status === 'loading' && <div className={styles.empty}>Searching hotels&hellip;</div>}
      {status === 'error' && <div className={`${styles.notice} ${styles.noticeError}`}>{error}</div>}

      {status === 'done' && meta && (
        <>
          <p className={styles.muted}>
            {meta.total} {meta.total === 1 ? 'hotel' : 'hotels'} found
          </p>
          {hotels.length === 0 ? (
            <div className={styles.empty}>
              No hotels match your search. Try other dates, a different city, or fewer filters.
            </div>
          ) : (
            <div className={styles.grid}>
              {hotels.map((hotel) => (
                <HotelCard key={hotel.id} hotel={hotel} searchQuery={cardQuery} />
              ))}
            </div>
          )}

          {meta.totalPages > 1 && (
            <div className={styles.pager}>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonSecondary}`}
                disabled={meta.page <= 1}
                onClick={() => goToPage(meta.page - 1)}
              >
                Previous
              </button>
              <span>
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonSecondary}`}
                disabled={meta.page >= meta.totalPages}
                onClick={() => goToPage(meta.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
