'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api/axios';
import FlightCard from './components/FlightCard';
import SearchFilter from './components/SearchFilter';
import type { Airport, Flight, PageResult } from './contract';

type SearchResponse = { outbound: PageResult<Flight>; return?: PageResult<Flight> };

function localDate(daysAhead = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
import { Suspense } from 'react';

function FlightsPageContent() {
  // ... all the existing code (unchanged)
  const [airports, setAirports] = useState<Airport[]>([]);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState(localDate(7));
  const [returnDate, setReturnDate] = useState(localDate(14));
  const [tripType, setTripType] = useState<'one-way' | 'round-trip'>('round-trip');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [cabinClass, setCabinClass] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxStops, setMaxStops] = useState('');
  const [sortBy, setSortBy] = useState('price');
  const [order, setOrder] = useState('asc');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<Airport[]>('/airports', { params: { limit: 100 } })
      .then(({ data }) => { if (active) setAirports(data); })
      .catch(() => { if (active) setError('Airport suggestions are temporarily unavailable. You can still search by airport code.'); });
    return () => { active = false; };
  }, []);

  const airportOptions = useMemo(() => airports.map((airport) => `${airport.code} — ${airport.city}, ${airport.country}`), [airports]);
  const airportValue = useCallback((value: string) => {
    const normalized = value.trim().toLowerCase();
    const match = airports.find((airport) => airport.code.toLowerCase() === normalized
      || airport.city.toLowerCase() === normalized
      || airport.name.toLowerCase() === normalized
      || `${airport.city}, ${airport.country}`.toLowerCase() === normalized);
    return match?.code ?? value.trim().split(' ')[0].toUpperCase();
  }, [airports]);

  const search = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    const originCode = airportValue(origin);
    const destinationCode = airportValue(destination);
    if (!originCode || !destinationCode) { setError('Enter an origin and destination airport code.'); return; }
    if (originCode === destinationCode) { setError('Choose two different airports.'); return; }
    if (!departureDate || (tripType === 'round-trip' && !returnDate)) { setError('Choose your travel date or dates.'); return; }
    if (returnDate && tripType === 'round-trip' && returnDate < departureDate) { setError('Your return date must be on or after your departure date.'); return; }
    setLoading(true); setError(''); setHasSearched(true);
    try {
      const params: Record<string, string | number> = {
        origin: originCode, destination: destinationCode, departureDate, adults, children, infants,
        sortBy, order, page: 1, limit: 20,
      };
      if (tripType === 'round-trip' && returnDate) params.returnDate = returnDate;
      if (cabinClass) params.cabinClass = cabinClass;
      if (minPrice) params.minPrice = Number(minPrice);
      if (maxPrice) params.maxPrice = Number(maxPrice);
      if (maxStops) params.maxStops = Number(maxStops);
      const { data } = await api.get<SearchResponse>('/flights/search', { params });
      setResults(data);
    } catch (requestError) {
      setResults(null);
      const message = requestError instanceof Error && 'response' in requestError
        ? ((requestError as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'We could not search flights right now.')
        : 'We could not search flights right now.';
      setError(Array.isArray(message) ? message.join(' ') : message);
    } finally { setLoading(false); }
  }, [adults, airportValue, cabinClass, children, departureDate, destination, infants, maxPrice, maxStops, minPrice, order, origin, returnDate, sortBy, tripType]);

  const resetFilters = () => { setCabinClass(''); setMinPrice(''); setMaxPrice(''); setMaxStops(''); setSortBy('price'); setOrder('asc'); };
  const outboundCount = results?.outbound.total ?? 0;
  const airportName = (code: string) => airports.find((airport) => airport.code === airportValue(code))?.city ?? airportValue(code);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Find your next departure</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">The right flight makes the whole trip.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">Compare fares, schedules, and cabin options from airlines in one place.</p>
          <form onSubmit={search} className="mt-8 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-slate-950/30 sm:p-5">
            <div className="mb-4 flex gap-2" role="group" aria-label="Trip type">
              {(['round-trip', 'one-way'] as const).map((type) => <button key={type} type="button" onClick={() => setTripType(type)} className={`rounded-full px-4 py-2 text-xs font-bold capitalize transition ${tripType === type ? 'bg-sky-100 text-sky-900' : 'text-slate-500 hover:bg-slate-100'}`}>{type.replace('-', ' ')}</button>)}
            </div>
            <datalist id="airport-options">{airportOptions.map((option) => <option key={option} value={option} />)}</datalist>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.15fr_1.15fr_1fr_1fr_0.8fr_0.8fr_auto]">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">From<input list="airport-options" value={origin} onChange={(event) => setOrigin(event.target.value)} placeholder="City or airport code" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">To<input list="airport-options" value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="City or airport code" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Departure<input type="date" min={localDate()} value={departureDate} onChange={(event) => setDepartureDate(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
              {tripType === 'round-trip' ? <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Return<input type="date" min={departureDate} value={returnDate} onChange={(event) => setReturnDate(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label> : <div className="hidden xl:block" />}
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Adults<input type="number" min="1" max="9" value={adults} onChange={(event) => setAdults(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Children<input type="number" min="0" max="8" value={children} onChange={(event) => setChildren(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Infants<input type="number" min="0" max={adults} value={infants} onChange={(event) => setInfants(Math.min(adults, Number(event.target.value)))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" /></label>
            </div>
            <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><p className="text-xs text-slate-500">Search airports by city, name, or IATA code.</p><button disabled={loading} className="rounded-xl bg-sky-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-900/15 transition hover:bg-sky-800 disabled:cursor-wait disabled:opacity-70">{loading ? 'Searching…' : 'Search flights'}</button></div>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <SearchFilter cabinClass={cabinClass} setCabinClass={setCabinClass} minPrice={minPrice} setMinPrice={setMinPrice} maxPrice={maxPrice} setMaxPrice={setMaxPrice} maxStops={maxStops} setMaxStops={setMaxStops} sortBy={sortBy} setSortBy={setSortBy} order={order} setOrder={setOrder} onApply={() => { if (hasSearched) void search(); }} onReset={resetFilters} />
          <div className="min-w-0">
            {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
            {loading ? <div className="space-y-4" aria-live="polite"><div className="h-44 animate-pulse rounded-2xl bg-slate-200" /><div className="h-44 animate-pulse rounded-2xl bg-slate-200" /></div> : hasSearched && results ? <>
              <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Available flights</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">{airportName(origin)} <span className="text-slate-400">to</span> {airportName(destination)}</h2></div><p className="text-sm text-slate-500">{outboundCount} outbound option{outboundCount === 1 ? '' : 's'} · {adults + children} seated traveler{adults + children === 1 ? '' : 's'}</p></div>
              {results.outbound.items.length ? <div className="space-y-4">{results.outbound.items.map((flight) => <FlightCard key={flight._id} flight={flight} />)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><p className="text-lg font-bold text-slate-900">No flights found for this search</p><p className="mt-2 text-sm text-slate-500">Try another date, remove a filter, or choose nearby airports.</p></div>}
              {results.return && <div className="mt-9"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Return flight</p><h3 className="mt-1 text-xl font-extrabold text-slate-900">{airportName(destination)} <span className="text-slate-400">to</span> {airportName(origin)}</h3></div>{results.return.items.length ? <div className="space-y-4">{results.return.items.map((flight) => <FlightCard key={flight._id} flight={flight} />)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">No return flights found. Try a different date.</div>}</div>}
            </> : <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-2xl">✈</div><h2 className="mt-4 text-xl font-extrabold text-slate-900">Your next trip starts here</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Choose your airports and dates above. Compare schedules, cabin options, and prices to find the flight that fits.</p></div>}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function FlightsPage() {
   return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading flights...</div>}>
      <FlightsPageContent />
    </Suspense>
  );
  
}
