'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { cabinLabels, formatAirport, formatDuration, formatPrice, type Flight } from '../contract';

function dateTime(value: string, timeZone?: string) {
  return new Intl.DateTimeFormat('en-US', { 
    weekday: 'short', month: 'long', day: 'numeric', 
    hour: 'numeric', minute: '2-digit',
    timeZone: timeZone || 'UTC' 
  }).format(new Date(value));
}

export default function FlightDetails({ flightId }: { flightId: string }) {
  const { user } = useAuth();
  const [flight, setFlight] = useState<Flight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get<Flight>(`/flights/${encodeURIComponent(flightId)}`)
      .then(({ data }) => { if (active) setFlight(data); })
      .catch((requestError: unknown) => {
        if (!active) return;
        const message = requestError instanceof Error && 'response' in requestError
          ? (requestError as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
        setError(Array.isArray(message) ? message.join(' ') : message ?? 'This flight could not be loaded. It may no longer be available.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [flightId]);

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12"><div className="h-72 animate-pulse rounded-3xl bg-slate-200" /></div>;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/flights" className="text-sm font-bold text-sky-800 hover:text-sky-950">← Back to flight search</Link>
        
        {error || !flight ? (
          <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">{error || 'Flight not found.'}</div>
        ) : (
          <>
            <div className="mt-6 overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl">
              <div className="border-b border-white/10 px-6 py-5 sm:px-9">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-sky-300">Flight details</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-2xl font-black sm:text-3xl">{flight.departureAirport?.city ?? 'Departure'} to {flight.arrivalAirport?.city ?? 'Arrival'}</h1>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">{flight.airline?.name ?? 'Airline'} · {flight.flightNumber}</span>
                </div>
              </div>
              <div className="grid gap-8 px-6 py-8 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:px-9 sm:py-10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Departure</p>
                  <p className="mt-2 text-2xl font-extrabold">{dateTime(flight.departureAt, flight.departureAirport?.timeZone)}</p>
                  <p className="mt-1 text-sm text-slate-300">{formatAirport(flight.departureAirport)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-200">{formatDuration(flight.durationMinutes ?? Math.round((new Date(flight.arrivalAt).getTime() - new Date(flight.departureAt).getTime()) / 60000))}</p>
                  <div className="relative my-3 h-px w-32 bg-white/30"><span className="absolute -top-1 right-0 h-2 w-2 rounded-full bg-sky-300" /></div>
                  <p className="text-xs text-slate-400">{flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop${flight.stops === 1 ? '' : 's'}`}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Arrival</p>
                  <p className="mt-2 text-2xl font-extrabold">{dateTime(flight.arrivalAt, flight.arrivalAirport?.timeZone)}</p>
                  <p className="mt-1 text-sm text-slate-300">{formatAirport(flight.arrivalAirport)}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <section>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Choose your cabin</p>
                    <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Available fares</h2>
                  </div>
                  <p className="text-xs text-slate-500">Prices per traveler</p>
                </div>
                <div className="space-y-3">
                  {flight.cabins?.length ? flight.cabins.map((cabin) => (
                    <article key={cabin._id} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-bold text-slate-900">{cabinLabels[cabin.cabinClass]}</h3>
                        <p className="mt-1 text-sm text-slate-500">{cabin.availableSeats ?? 0} seats available · {cabin.checkedBaggageKg ?? 0} kg checked baggage</p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xl font-extrabold text-slate-900">{formatPrice(cabin.price, cabin.currency)}</p>
                        <p className="text-xs text-slate-500">per traveler</p>
                      </div>
                    </article>
                  )) : (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">There are no active cabin fares for this flight.</div>
                  )}
                </div>
              </section>

              <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-slate-900">Flight information</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Airline</dt><dd className="text-right font-semibold text-slate-800">{flight.airline?.name ?? '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Flight number</dt><dd className="font-semibold text-slate-800">{flight.flightNumber}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Aircraft</dt><dd className="text-right font-semibold text-slate-800">{flight.aircraft || 'Not specified'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Cancellation</dt><dd className="text-right font-semibold text-slate-800">{flight.policy?.allowCancellation ? 'Cancellation available' : 'See airline policy'}</dd></div>
                </dl>
                
                {flight.policy?.terms && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Airline terms</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{flight.policy.terms}</p>
                  </div>
                )}

                {/* THE FIX: Add the Book Button here */}
                {user ? (
                  <Link 
                    href={`/flights/${flightId}/book`}
                    className="mt-6 block w-full rounded-xl bg-sky-700 px-4 py-3 text-center text-sm font-bold text-white hover:bg-sky-800 transition"
                  >
                    Book this flight
                  </Link>
                ) : (
                                    <Link 
                    href={`/login?redirect=/flights/${flightId}/book`}
                    className="mt-6 block w-full rounded-xl bg-sky-700 px-4 py-3 text-center text-sm font-bold text-white hover:bg-sky-800 transition"
                  >
                    Sign in to book
                  </Link>
                  
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
