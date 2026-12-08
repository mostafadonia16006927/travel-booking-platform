'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import type { Airline, Airport, Cabin, Flight, PageResult } from '@/app/flights/contract';
import { cabinLabels, formatAirport } from '@/app/flights/contract';

type CabinDraft = { cabinClass: Cabin['cabinClass']; capacity: string; price: string; currency: string; checkedBaggageKg: string; carryOnBaggageKg: string };
type FlightDraft = { airlineId: string; flightNumber: string; departureAirportId: string; arrivalAirportId: string; departureAt: string; arrivalAt: string; stops: string; aircraft: string };

const blankFlight: FlightDraft = { airlineId: '', flightNumber: '', departureAirportId: '', arrivalAirportId: '', departureAt: '', arrivalAt: '', stops: '0', aircraft: '' };
const blankCabin: CabinDraft = { cabinClass: 'economy', capacity: '120', price: '', currency: 'USD', checkedBaggageKg: '23', carryOnBaggageKg: '7' };
const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100';

function explain(error: unknown, fallback: string) {
  if (error instanceof Error && 'response' in error) {
    const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
    return Array.isArray(message) ? message.join(' ') : message || fallback;
  }
  return fallback;
}

function formatted(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function AdminFlightsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [selectedAirline, setSelectedAirline] = useState('');
  const [flights, setFlights] = useState<Flight[]>([]);
  const [draft, setDraft] = useState<FlightDraft>(blankFlight);
  const [cabins, setCabins] = useState<CabinDraft[]>([{ ...blankCabin }]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingFlights, setLoadingFlights] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') return;
    let active = true;
    Promise.all([api.get<Airline[]>('/airlines'), api.get<Airport[]>('/airports', { params: { limit: 100 } })])
      .then(([airlineResponse, airportResponse]) => {
        if (!active) return;
        setAirlines(airlineResponse.data);
        setAirports(airportResponse.data);
      })
      .catch((requestError: unknown) => { if (active) setError(explain(requestError, 'Could not load airlines and airports.')); })
      .finally(() => { if (active) setLoadingData(false); });
    return () => { active = false; };
  }, [authLoading, user]);

  const selectedAirlineName = useMemo(() => airlines.find((airline) => airline._id === selectedAirline)?.name ?? '', [airlines, selectedAirline]);

  const loadFlights = useCallback(async (airlineId: string) => {
    setSelectedAirline(airlineId);
    setFlights([]);
    setError('');
    if (!airlineId) return;
    setLoadingFlights(true);
    try {
      const { data } = await api.get<PageResult<Flight>>(`/airlines/${encodeURIComponent(airlineId)}/flights`, { params: { page: 1, limit: 100 } });
      setFlights(data.items);
    } catch (requestError) { setError(explain(requestError, 'Could not load this airline’s flights.')); }
    finally { setLoadingFlights(false); }
  }, []);

  const updateDraft = (key: keyof FlightDraft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const updateCabin = (index: number, key: keyof CabinDraft, value: string) => setCabins((current) => current.map((cabin, cabinIndex) => cabinIndex === index ? { ...cabin, [key]: value } : cabin));

  const createFlight = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setNotice('');
    if (!selectedAirline) { setError('Choose an airline before creating a flight.'); return; }
    if (draft.departureAirportId === draft.arrivalAirportId) { setError('Departure and arrival airports must be different.'); return; }
    setSaving(true);
    try {
      const payload = {
        airlineId: selectedAirline,
        flightNumber: draft.flightNumber.trim(),
        departureAirportId: draft.departureAirportId,
        arrivalAirportId: draft.arrivalAirportId,
        departureAt: draft.departureAt,
        arrivalAt: draft.arrivalAt,
        stops: Number(draft.stops),
        aircraft: draft.aircraft.trim(),
        cabins: cabins.map((cabin) => ({
          cabinClass: cabin.cabinClass,
          capacity: Number(cabin.capacity),
          price: Number(cabin.price),
          currency: cabin.currency.toUpperCase(),
          checkedBaggageKg: Number(cabin.checkedBaggageKg),
          carryOnBaggageKg: Number(cabin.carryOnBaggageKg),
        })),
      };
      await api.post<Flight>('/flights', payload);
      await loadFlights(selectedAirline);
      setDraft({ ...blankFlight, airlineId: selectedAirline });
      setCabins([{ ...blankCabin }]);
      setFormOpen(false);
      setNotice('Flight created and added to the schedule.');
    } catch (requestError) { setError(explain(requestError, 'Could not create this flight. Check the schedule and cabin details.')); }
    finally { setSaving(false); }
  };

  const cancelFlight = async (flight: Flight) => {
    if (!window.confirm(`Cancel flight ${flight.flightNumber}? This will remove it from public search.`)) return;
    setError(''); setNotice('');
    try {
      await api.patch(`/flights/${encodeURIComponent(flight._id)}/cancel`);
      await loadFlights(selectedAirline);
      setNotice(`${flight.flightNumber} was cancelled.`);
    } catch (requestError) { setError(explain(requestError, 'Could not cancel this flight.')); }
  };

  if (authLoading || (user?.role === 'admin' && loadingData)) return <div className="mx-auto max-w-7xl px-4 py-12"><div className="h-48 animate-pulse rounded-3xl bg-slate-200" /></div>;
  if (!user || user.role !== 'admin') return <main className="mx-auto max-w-3xl px-4 py-16 text-center"><div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Administrator access</p><h1 className="mt-2 text-2xl font-extrabold text-slate-900">This dashboard is for administrators</h1><p className="mt-2 text-sm text-slate-500">Sign in with an administrator account to manage flight inventory.</p><Link href="/login" className="mt-5 inline-flex rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white hover:bg-sky-800">Go to sign in</Link></div></main>;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><Link href="/admin" className="text-sm font-semibold text-sky-800 hover:text-sky-950">← Admin dashboard</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Flight operations</p><h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Manage flights</h1><p className="mt-2 text-sm text-slate-500">Review airline schedules, publish new inventory, and cancel flights.</p></div><button type="button" onClick={() => { setDraft({ ...blankFlight, airlineId: selectedAirline }); setFormOpen((open) => !open); setError(''); }} disabled={!selectedAirline} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">{formOpen ? 'Close form' : '+ Create flight'}</button></div>

        {error && <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
        {notice && <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><label htmlFor="airline-select" className="block text-sm font-bold text-slate-800">Airline</label><p className="mt-1 text-xs text-slate-500">Choose an airline to view its flight schedule and manage inventory.</p><select id="airline-select" value={selectedAirline} onChange={(event) => void loadFlights(event.target.value)} className={`${inputClass} max-w-xl`}><option value="">Select an airline</option>{airlines.map((airline) => <option key={airline._id} value={airline._id}>{airline.name} ({airline.code})</option>)}</select>{!airlines.length && <p className="mt-3 text-sm text-amber-700">No active airlines found. Add an airline before creating flights.</p>}</section>

        {formOpen && <form onSubmit={createFlight} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">New inventory</p><h2 className="mt-1 text-xl font-extrabold text-slate-900">Create a flight</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{selectedAirlineName}</span></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">Flight number<input required maxLength={20} value={draft.flightNumber} onChange={(event) => updateDraft('flightNumber', event.target.value)} placeholder="e.g. DE204" className={inputClass} /></label>
            <label className="text-sm font-semibold text-slate-700">Departure airport<select required value={draft.departureAirportId} onChange={(event) => updateDraft('departureAirportId', event.target.value)} className={inputClass}><option value="">Select airport</option>{airports.map((airport) => <option key={airport._id} value={airport._id}>{airport.code} — {airport.city}, {airport.country}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">Arrival airport<select required value={draft.arrivalAirportId} onChange={(event) => updateDraft('arrivalAirportId', event.target.value)} className={inputClass}><option value="">Select airport</option>{airports.map((airport) => <option key={airport._id} value={airport._id}>{airport.code} — {airport.city}, {airport.country}</option>)}</select></label>
            <label className="text-sm font-semibold text-slate-700">Departure date &amp; time<input required type="datetime-local" value={draft.departureAt} onChange={(event) => updateDraft('departureAt', event.target.value)} className={inputClass} /></label>
            <label className="text-sm font-semibold text-slate-700">Arrival date &amp; time<input required type="datetime-local" value={draft.arrivalAt} onChange={(event) => updateDraft('arrivalAt', event.target.value)} className={inputClass} /></label>
            <label className="text-sm font-semibold text-slate-700">Aircraft<input maxLength={100} value={draft.aircraft} onChange={(event) => updateDraft('aircraft', event.target.value)} placeholder="e.g. Airbus A320" className={inputClass} /></label>
            <label className="text-sm font-semibold text-slate-700">Number of stops<input required type="number" min="0" max="8" value={draft.stops} onChange={(event) => updateDraft('stops', event.target.value)} className={inputClass} /></label>
          </div>

          <div className="mt-8 flex items-center justify-between gap-4"><div><h3 className="font-bold text-slate-900">Cabin inventory</h3><p className="mt-1 text-xs text-slate-500">Add at least one fare and seat capacity.</p></div><button type="button" onClick={() => setCabins((current) => current.length >= 4 ? current : [...current, { ...blankCabin, cabinClass: (['economy', 'premium_economy', 'business', 'first'].find((value) => !current.some((cabin) => cabin.cabinClass === value)) ?? 'first') as CabinDraft['cabinClass'] }])} disabled={cabins.length >= 4} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">+ Add cabin</button></div>
          <div className="mt-4 space-y-4">{cabins.map((cabin, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold text-slate-800">Cabin {index + 1}</p>{cabins.length > 1 && <button type="button" onClick={() => setCabins((current) => current.filter((_, cabinIndex) => cabinIndex !== index))} className="text-xs font-semibold text-rose-700 hover:text-rose-900">Remove</button>}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-semibold text-slate-600">Cabin class<select value={cabin.cabinClass} onChange={(event) => updateCabin(index, 'cabinClass', event.target.value)} className={inputClass}>{(Object.keys(cabinLabels) as Cabin['cabinClass'][]).map((key) => <option key={key} value={key} disabled={cabins.some((other, otherIndex) => otherIndex !== index && other.cabinClass === key)}>{cabinLabels[key]}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Seat capacity<input required type="number" min="1" value={cabin.capacity} onChange={(event) => updateCabin(index, 'capacity', event.target.value)} className={inputClass} /></label><label className="text-xs font-semibold text-slate-600">Price per seat<input required type="number" min="0" step="0.01" value={cabin.price} onChange={(event) => updateCabin(index, 'price', event.target.value)} placeholder="0.00" className={inputClass} /></label><label className="text-xs font-semibold text-slate-600">Currency<input required minLength={3} maxLength={3} value={cabin.currency} onChange={(event) => updateCabin(index, 'currency', event.target.value.toUpperCase())} className={inputClass} /></label><label className="text-xs font-semibold text-slate-600">Checked baggage (kg)<input type="number" min="0" value={cabin.checkedBaggageKg} onChange={(event) => updateCabin(index, 'checkedBaggageKg', event.target.value)} className={inputClass} /></label><label className="text-xs font-semibold text-slate-600">Carry-on baggage (kg)<input type="number" min="0" value={cabin.carryOnBaggageKg} onChange={(event) => updateCabin(index, 'carryOnBaggageKg', event.target.value)} className={inputClass} /></label></div></div>)}</div>
          <div className="mt-6 flex justify-end"><button disabled={saving} className="rounded-xl bg-sky-700 px-6 py-3 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-60">{saving ? 'Creating…' : 'Create flight'}</button></div>
        </form>}

        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center"><div><h2 className="font-bold text-slate-900">{selectedAirlineName ? `${selectedAirlineName} schedule` : 'Flight schedule'}</h2><p className="mt-1 text-xs text-slate-500">{selectedAirline ? `${flights.length} flight${flights.length === 1 ? '' : 's'} shown` : 'Select an airline to load its schedule.'}</p></div>{loadingFlights && <span className="text-xs font-medium text-sky-700" aria-live="polite">Updating schedule…</span>}</div>
          {loadingFlights ? <div className="space-y-3 p-5"><div className="h-12 animate-pulse rounded-lg bg-slate-100" /><div className="h-12 animate-pulse rounded-lg bg-slate-100" /></div> : !selectedAirline ? <div className="px-5 py-12 text-center text-sm text-slate-500">Choose an airline above to manage its flights.</div> : flights.length === 0 ? <div className="px-5 py-12 text-center"><p className="font-semibold text-slate-800">No flights in this schedule yet</p><p className="mt-1 text-sm text-slate-500">Create the first flight to publish inventory for this airline.</p></div> : <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-100 text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-bold">Flight</th><th className="px-5 py-3 font-bold">Route</th><th className="px-5 py-3 font-bold">Departure</th><th className="px-5 py-3 font-bold">Arrival</th><th className="px-5 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{flights.map((flight) => <tr key={flight._id} className="align-middle"><td className="whitespace-nowrap px-5 py-4"><p className="font-bold text-slate-900">{flight.flightNumber}</p><p className="mt-1 text-xs text-slate-500">{flight.aircraft || 'Aircraft not set'}</p></td><td className="whitespace-nowrap px-5 py-4 text-slate-700">{formatAirport(flight.departureAirport ?? airports.find((airport) => airport._id === flight.departureAirportId))}<span className="mx-2 text-slate-400">→</span>{formatAirport(flight.arrivalAirport ?? airports.find((airport) => airport._id === flight.arrivalAirportId))}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatted(flight.departureAt)}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatted(flight.arrivalAt)}</td><td className="whitespace-nowrap px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${flight.status === 'cancelled' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{flight.status === 'cancelled' ? 'Cancelled' : 'Scheduled'}</span></td><td className="whitespace-nowrap px-5 py-4 text-right">{flight.status !== 'cancelled' && <button type="button" onClick={() => void cancelFlight(flight)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">Cancel flight</button>}</td></tr>)}</tbody></table></div>}
        </section>
      </div>
    </div>
  );
}
