'use client';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getErrorMessage, searchHotels } from '../lib/hotels-api';
import type { HotelSummary, PageMeta } from '../lib/types';
import HotelCard from './HotelCard';

function todayLocal() {
  return new Date().toLocaleDateString('en-CA');
}

type Status = 'idle' | 'loading' | 'error' | 'done';

export default function HotelSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();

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

  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);

  const query = searchParams.toString();

    useEffect(() => {
    void (async () => {
      const p = new URLSearchParams(query);
      const hasPlace = p.get('city') || p.get('country');
      
      if (!p.get('checkIn') || !p.get('checkOut') || !hasPlace) {
        setStatus('idle');
        return;
      }

      let cancelled = false;
      setStatus('loading');
      setError('');

      try {
        const result = await searchHotels({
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
        });

        if (!cancelled) {
          setHotels(result.data);
          setMeta(result.meta);
          setStatus('done');
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
          setStatus('error');
        }
      }

      return () => {
        cancelled = true;
      };
    })();
  }, [query]);

  

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!city.trim() && !country.trim()) return setFormError('Enter a city or a country.');
    if (!checkIn || !checkOut) return setFormError('Choose your check-in and check-out dates.');
    if (checkIn < todayLocal()) return setFormError('Check-in cannot be in the past.');
    if (checkOut <= checkIn) return setFormError('Check-out must be after check-in.');
    if (Number(guests) < 1) return setFormError('At least 1 guest is required.');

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

  const cardQuery = (() => {
    const p = new URLSearchParams(query);
    const keep = new URLSearchParams();
    for (const key of ['checkIn', 'checkOut', 'guests', 'rooms']) {
      const value = p.get(key);
      if (value) keep.set(key, value);
    }
    return keep.toString();
  })();

  const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";
  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Find your hotel</h1>
      <p className="text-slate-500 mb-8">Search by city or country, choose your dates and see what is available.</p>

      <form className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8" onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className={labelClass}>City<input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Cairo" /></label>
          <label className={labelClass}>Country (optional)<input className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Egypt" /></label>
          <label className={labelClass}>Check-in<input className={inputClass} type="date" value={checkIn} min={todayLocal()} onChange={(e) => setCheckIn(e.target.value)} /></label>
          <label className={labelClass}>Check-out<input className={inputClass} type="date" value={checkOut} min={checkIn || todayLocal()} onChange={(e) => setCheckOut(e.target.value)} /></label>
          
          <label className={labelClass}>Guests<input className={inputClass} type="number" min={1} value={guests} onChange={(e) => setGuests(e.target.value)} /></label>
          <label className={labelClass}>Rooms<input className={inputClass} type="number" min={1} value={rooms} onChange={(e) => setRooms(e.target.value)} /></label>
          <label className={labelClass}>Min price / night<input className={inputClass} type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} /></label>
          <label className={labelClass}>Max price / night<input className={inputClass} type="number" min={0} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} /></label>

          <label className={labelClass}>Minimum rating
            <select className={inputClass} value={minRating} onChange={(e) => setMinRating(e.target.value)}>
              <option value="">Any</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
              <option value="4">4+</option>
              <option value="5">5</option>
            </select>
          </label>
          <label className={labelClass}>Sort by
            <select className={inputClass} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating-desc">Rating: high to low</option>
              <option value="rating-asc">Rating: low to high</option>
            </select>
          </label>
          <div className="lg:col-span-2 flex items-end">
            <button type="submit" className="w-full rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-700 transition">
              Search hotels
            </button>
          </div>
        </div>
        {formError && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">{formError}</div>}
      </form>

      {status === 'idle' && <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500">Enter a destination and your dates to see available hotels.</div>}
      {status === 'loading' && <div className="text-center py-20 text-slate-500">Searching hotels...</div>}
      {status === 'error' && <div className="rounded-xl bg-red-50 p-4 text-red-700 border border-red-200">{error}</div>}

      {status === 'done' && meta && (
        <>
          <p className="text-sm font-medium text-slate-500 mb-4">{meta.total} {meta.total === 1 ? 'hotel' : 'hotels'} found</p>
          {hotels.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500">
              No hotels match your search. Try other dates, a different city, or fewer filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hotels.map((hotel) => (
                <HotelCard key={hotel.id} hotel={hotel} searchQuery={cardQuery} />
              ))}
            </div>
          )}
          {meta.totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-12">
              <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50" disabled={meta.page <= 1} onClick={() => goToPage(meta.page - 1)}>Previous</button>
              <span className="text-sm font-medium text-slate-600">Page {meta.page} of {meta.totalPages}</span>
              <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50" disabled={meta.page >= meta.totalPages} onClick={() => goToPage(meta.page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}