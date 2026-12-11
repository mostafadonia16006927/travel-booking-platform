'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useDialog } from '@/context/DialogContext';
import { useToast } from '@/context/ToastContext';
import type { Airline, Airport, Cabin, Flight, PageResult } from '@/app/flights/contract';
import { cabinLabels, formatAirport } from '@/app/flights/contract';

type CabinDraft = { cabinClass: Cabin['cabinClass']; capacity: string; price: string; currency: string; checkedBaggageKg: string; carryOnBaggageKg: string };
type FlightDraft = { airlineId: string; flightNumber: string; departureAirportId: string; arrivalAirportId: string; departureAt: string; arrivalAt: string; stops: string; aircraft: string };

interface Passenger {
  fullName: string;
  passportNumber: string;
}

interface Booking {
  _id: string;
  reference?: string;
  status: string;
  passengers: Passenger[];
}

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
  const { confirmDialog } = useDialog();
  const { showToast } = useToast();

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

  // New Airline State
  const [newAirlineName, setNewAirlineName] = useState('');
  const [newAirlineCode, setNewAirlineCode] = useState('');
  const [newAirlineCountry, setNewAirlineCountry] = useState('');

  // New Airport State
  const [newAirportName, setNewAirportName] = useState('');
  const [newAirportCode, setNewAirportCode] = useState('');
  const [newAirportCity, setNewAirportCity] = useState('');
  const [newAirportCountry, setNewAirportCountry] = useState('');
  const [newAirportTz, setNewAirportTz] = useState('Africa/Cairo');

  // Passengers Modal State
  const [viewingPassengers, setViewingPassengers] = useState<Flight | null>(null);
  const [passengerData, setPassengerData] = useState<Booking[]>([]);
  const [passengersLoading, setPassengersLoading] = useState(false);

  const apiBase = (api.defaults.baseURL || 'http://localhost:3000/api').replace(/\/$/, '');

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [airlineResponse, airportResponse] = await Promise.all([
        api.get<Airline[]>('/airlines'),
        api.get<Airport[]>('/airports', { params: { limit: 100 } }),
      ]);
      setAirlines(airlineResponse.data);
      setAirports(airportResponse.data);
    } catch (requestError) {
      setError(explain(requestError, 'Could not load airlines and airports.'));
    } finally {
      setLoadingData(false);
    }
  }, []);

    useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') return;
    
    // Wrap in an async IIFE to avoid synchronous setState warning
    void (async () => {
      await fetchData();
    })();
  }, [authLoading, user, fetchData]);

  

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
    } catch (requestError) {
      setError(explain(requestError, 'Could not load this airline’s flights.'));
    } finally {
      setLoadingFlights(false);
    }
  }, []);

  const updateDraft = (key: keyof FlightDraft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const updateCabin = (index: number, key: keyof CabinDraft, value: string) => setCabins((current) => current.map((cabin, cabinIndex) => cabinIndex === index ? { ...cabin, [key]: value } : cabin));

  const createAirline = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setNotice('');
    try {
      await api.post('/airlines', { name: newAirlineName, code: newAirlineCode, country: newAirlineCountry });
      setNotice('Airline created successfully.');
      setNewAirlineName(''); setNewAirlineCode(''); setNewAirlineCountry('');
      void fetchData();
    } catch (err) {
      setError(explain(err, 'Could not create airline.'));
    }
  };

  const createAirport = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setNotice('');
    try {
      await api.post('/airports', {
        name: newAirportName,
        code: newAirportCode,
        city: newAirportCity,
        country: newAirportCountry,
        timeZone: newAirportTz,
      });
      setNotice('Airport created successfully.');
      setNewAirportName(''); setNewAirportCode(''); setNewAirportCity(''); setNewAirportCountry('');
      void fetchData();
    } catch (err) {
      setError(explain(err, 'Could not create airport.'));
    }
  };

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
          cabinClass: cabin.cabinClass.toLowerCase(),
          capacity: Number(cabin.capacity),
          price: Number(cabin.price),
          currency: cabin.currency.toUpperCase() || 'EGP',
          checkedBaggageKg: Number(cabin.checkedBaggageKg) || 23,
          carryOnBaggageKg: Number(cabin.carryOnBaggageKg) || 7,
          extraBaggageOptions: [],
        })),
      };
      await api.post<Flight>('/flights', payload);
      await loadFlights(selectedAirline);
      setDraft({ ...blankFlight, airlineId: selectedAirline });
      setCabins([{ ...blankCabin }]);
      setFormOpen(false);
      setNotice('Flight created and added to the schedule.');
    } catch (requestError) {
      setError(explain(requestError, 'Could not create this flight. Check the schedule and cabin details.'));
    } finally {
      setSaving(false);
    }
  };

  const cancelFlight = async (flight: Flight) => {
    const ok = await confirmDialog(
      `Cancel flight ${flight.flightNumber}? This will remove it from public search.`,
      { title: 'Cancel flight', confirmLabel: 'Cancel flight', danger: true },
    );
    if (!ok) return;
    setError(''); setNotice('');
    try {
      await api.patch(`/flights/${encodeURIComponent(flight._id)}/cancel`);
      await loadFlights(selectedAirline);
      setNotice(`${flight.flightNumber} was cancelled.`);
    } catch (requestError) {
      setError(explain(requestError, 'Could not cancel this flight.'));
    }
  };

  const handleViewPassengers = async (flight: Flight) => {
    setViewingPassengers(flight);
    setPassengerData([]);
    setPassengersLoading(true);
    try {
      const res = await api.get<Booking[]>(`/flight-bookings/flight/${flight._id}`);
      setPassengerData(res.data);
    } catch (err) {
      showToast(explain(err, 'Failed to load passengers.'), 'error');
      setViewingPassengers(null);
    } finally {
      setPassengersLoading(false);
    }
  };

  if (authLoading || (user?.role === 'admin' && loadingData)) return <div className="mx-auto max-w-7xl px-4 py-12"><div className="h-48 animate-pulse rounded-3xl bg-slate-200" /></div>;
  if (!user || user.role !== 'admin') return <main className="mx-auto max-w-3xl px-4 py-16 text-center"><div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Administrator access</p><h1 className="mt-2 text-2xl font-extrabold text-slate-900">This dashboard is for administrators</h1><Link href="/login" className="mt-5 inline-flex rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white hover:bg-sky-800">Go to sign in</Link></div></main>;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Link href="/admin" className="text-sm font-semibold text-sky-800 hover:text-sky-950">← Admin dashboard</Link>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Flight operations</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Manage flights</h1>
          </div>
        </div>

        {error && <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
        {notice && <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          {/* Create Airline Form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">1. Create an Airline</h2>
            <form onSubmit={createAirline} className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Name<input required value={newAirlineName} onChange={(e) => setNewAirlineName(e.target.value)} placeholder="EgyptAir" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Code<input required maxLength={3} value={newAirlineCode} onChange={(e) => setNewAirlineCode(e.target.value)} placeholder="MS" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Country<input required value={newAirlineCountry} onChange={(e) => setNewAirlineCountry(e.target.value)} placeholder="Egypt" className={inputClass} /></label>
              <button type="submit" className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-700 sm:col-span-2">Create Airline</button>
            </form>
          </section>

          {/* Create Airport Form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">2. Create an Airport</h2>
            <form onSubmit={createAirport} className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Name<input required value={newAirportName} onChange={(e) => setNewAirportName(e.target.value)} placeholder="Cairo Intl" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Code<input required maxLength={3} value={newAirportCode} onChange={(e) => setNewAirportCode(e.target.value)} placeholder="CAI" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">City<input required value={newAirportCity} onChange={(e) => setNewAirportCity(e.target.value)} placeholder="Cairo" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Country<input required value={newAirportCountry} onChange={(e) => setNewAirportCountry(e.target.value)} placeholder="Egypt" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Time Zone<input required value={newAirportTz} onChange={(e) => setNewAirportTz(e.target.value)} placeholder="Africa/Cairo" className={inputClass} /></label>
              <button type="submit" className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-700 sm:col-span-2">Create Airport</button>
            </form>
          </section>
        </div>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label htmlFor="airline-select" className="block text-sm font-bold text-slate-800">3. Manage an Airline&apos;s Flights</label>
          <select id="airline-select" value={selectedAirline} onChange={(event) => void loadFlights(event.target.value)} className={`${inputClass} max-w-xl`}>
            <option value="">Select an airline</option>
            {airlines.map((airline) => <option key={airline._id} value={airline._id}>{airline.name} ({airline.code})</option>)}
          </select>
          {selectedAirline && (
            <button type="button" onClick={() => { setDraft({ ...blankFlight, airlineId: selectedAirline }); setFormOpen((open) => !open); setError(''); }} className="mt-4 rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-800">
              {formOpen ? 'Close Flight Form' : '+ Create Flight for this Airline'}
            </button>
          )}
        </section>

        {formOpen && (
          <form onSubmit={createFlight} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-extrabold text-slate-900">Create a flight</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm font-semibold text-slate-700">Flight number<input required maxLength={20} value={draft.flightNumber} onChange={(event) => updateDraft('flightNumber', event.target.value)} placeholder="e.g. MS204" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Departure airport<select required value={draft.departureAirportId} onChange={(event) => updateDraft('departureAirportId', event.target.value)} className={inputClass}><option value="">Select airport</option>{airports.map((airport) => <option key={airport._id} value={airport._id}>{airport.code} — {airport.city}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Arrival airport<select required value={draft.arrivalAirportId} onChange={(event) => updateDraft('arrivalAirportId', event.target.value)} className={inputClass}><option value="">Select airport</option>{airports.map((airport) => <option key={airport._id} value={airport._id}>{airport.code} — {airport.city}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Departure date &amp; time<input required type="datetime-local" value={draft.departureAt} onChange={(event) => updateDraft('departureAt', event.target.value)} className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Arrival date &amp; time<input required type="datetime-local" value={draft.arrivalAt} onChange={(event) => updateDraft('arrivalAt', event.target.value)} className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Aircraft<input maxLength={100} value={draft.aircraft} onChange={(event) => updateDraft('aircraft', event.target.value)} placeholder="Airbus A320" className={inputClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Number of stops<input required type="number" min="0" max="8" value={draft.stops} onChange={(event) => updateDraft('stops', event.target.value)} className={inputClass} /></label>
            </div>
            <div className="mt-8 flex items-center justify-between"><h3 className="font-bold text-slate-900">Cabin inventory</h3><button type="button" onClick={() => setCabins((current) => current.length >= 4 ? current : [...current, { ...blankCabin }])} disabled={cabins.length >= 4} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">+ Add cabin</button></div>
            <div className="mt-4 space-y-4">{cabins.map((cabin, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold text-slate-800">Cabin {index + 1}</p>{cabins.length > 1 && <button type="button" onClick={() => setCabins((current) => current.filter((_, i) => i !== index))} className="text-xs font-semibold text-rose-700">Remove</button>}</div><div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold text-slate-600">Class<select value={cabin.cabinClass} onChange={(event) => updateCabin(index, 'cabinClass', event.target.value)} className={inputClass}>{Object.keys(cabinLabels).map((key) => <option key={key} value={key} disabled={cabins.some((other, i) => i !== index && other.cabinClass === key)}>{cabinLabels[key as keyof typeof cabinLabels]}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Capacity<input required type="number" min="1" value={cabin.capacity} onChange={(event) => updateCabin(index, 'capacity', event.target.value)} className={inputClass} /></label><label className="text-xs font-semibold text-slate-600">Price<input required type="number" min="0" value={cabin.price} onChange={(event) => updateCabin(index, 'price', event.target.value)} className={inputClass} /></label></div></div>)}</div>
            <div className="mt-6 flex justify-end"><button disabled={saving} className="rounded-xl bg-sky-700 px-6 py-3 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-60">{saving ? 'Creating…' : 'Create flight'}</button></div>
          </form>
        )}

        {selectedAirline && (
          <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">{selectedAirlineName} Schedule</h2></div>
            {loadingFlights ? <div className="p-5">Loading...</div> : flights.length === 0 ? <div className="p-5 text-sm text-slate-500">No flights yet.</div> : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-bold">Flight</th><th className="px-5 py-3 font-bold">Route</th><th className="px-5 py-3 font-bold">Departure</th><th className="px-5 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {flights.map((flight) => (
                      <tr key={flight._id}>
                        <td className="px-5 py-4 font-bold text-slate-900">{flight.flightNumber}</td>
                        <td className="px-5 py-4">{formatAirport(flight.departureAirport)} → {formatAirport(flight.arrivalAirport)}</td>
                        <td className="px-5 py-4">{formatted(flight.departureAt)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${flight.status === 'cancelled' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                            {flight.status === 'cancelled' ? 'Cancelled' : 'Scheduled'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right space-x-3">
                          <button onClick={() => void handleViewPassengers(flight)} className="text-xs font-bold text-sky-700 hover:underline">
                            View Passengers
                          </button>
                          {flight.status !== 'cancelled' && (
                            <button onClick={() => void cancelFlight(flight)} className="text-xs font-bold text-rose-700 hover:underline">
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Passengers Modal */}
      {viewingPassengers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">Passengers for {viewingPassengers.flightNumber}</h3>
              <button onClick={() => setViewingPassengers(null)} aria-label="Close" className="text-slate-500 hover:text-red-600 font-bold">✕</button>
            </div>

            <div className="overflow-y-auto flex-1">
              {passengersLoading ? (
                <p className="text-center text-slate-500 py-8">Loading...</p>
              ) : passengerData.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No bookings for this flight yet.</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b text-slate-600">
                    <tr><th className="p-2">Ref</th><th className="p-2">Passenger</th><th className="p-2">Passport</th><th className="p-2">Status</th></tr>
                  </thead>
                  <tbody>
                    {passengerData.map((booking: Booking) =>
                      booking.passengers?.map((p: Passenger, i: number) => (
                        <tr key={`${booking._id}-${i}`} className="border-b">
                          <td className="p-2">{booking.reference || 'N/A'}</td>
                          <td className="p-2">{p.fullName}</td>
                          <td className="p-2">{p.passportNumber}</td>
                          <td className="p-2">{booking.status}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 pt-4 border-t flex justify-end">
              <a
                href={`${apiBase}/flights/${viewingPassengers._id}/passengers/export`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Export CSV
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}