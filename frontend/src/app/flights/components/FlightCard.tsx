'use client';

import Link from 'next/link';
import type { Flight } from '../contract';
import { formatAirport, formatDuration, formatPrice } from '../contract';

function time(value: string, timeZone?: string) {
  return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', timeZone: timeZone || 'UTC' }).format(new Date(value));
}

function date(value: string, timeZone?: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: timeZone || 'UTC' }).format(new Date(value));
}

export default function FlightCard({ flight }: { flight: Flight }) {
  const duration = flight.durationMinutes ?? Math.max(0, Math.round((new Date(flight.arrivalAt).getTime() - new Date(flight.departureAt).getTime()) / 60000));
  const cheapestCabin = flight.cabins?.reduce((best, cabin) => cabin.price < best.price ? cabin : best, flight.cabins[0]);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-sky-200 hover:shadow-md">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xs font-extrabold text-sky-800">{flight.airline?.code ?? '✈'}</div>
            <div className="min-w-0"><p className="truncate font-bold text-slate-900">{flight.airline?.name ?? 'Airline'}</p><p className="text-xs text-slate-500">{flight.flightNumber}{flight.aircraft ? ` · ${flight.aircraft}` : ''}</p></div>
          </div>
          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:max-w-lg">
            {/* DEPARTURE - NOW WITH TIMEZONE */}
            <div>
              <p className="text-xl font-extrabold tracking-tight text-slate-900">
                {time(flight.departureAt, flight.departureAirport?.timeZone)}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{formatAirport(flight.departureAirport)}</p>
              <p className="text-[11px] text-slate-400">{date(flight.departureAt, flight.departureAirport?.timeZone)}</p>
            </div>
            
            <div className="min-w-20 text-center">
              <p className="text-xs font-semibold text-slate-600">{formatDuration(duration)}</p>
              <div className="relative my-2 h-px bg-slate-200"><span className="absolute -top-1 right-0 h-2 w-2 rounded-full bg-sky-500" /></div>
              <p className="text-[11px] text-slate-500">{flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop${flight.stops === 1 ? '' : 's'}`}</p>
            </div>
            
            {/* ARRIVAL - NOW WITH TIMEZONE */}
            <div className="text-right">
              <p className="text-xl font-extrabold tracking-tight text-slate-900">
                {time(flight.arrivalAt, flight.arrivalAirport?.timeZone)}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{formatAirport(flight.arrivalAirport)}</p>
              <p className="text-[11px] text-slate-400">{date(flight.arrivalAt, flight.arrivalAirport?.timeZone)}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-4 sm:min-w-40 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div className="sm:text-right"><p className="text-xs text-slate-500">From</p><p className="text-2xl font-extrabold text-slate-900">{formatPrice(flight.lowestPrice ?? cheapestCabin?.price ?? 0, cheapestCabin?.currency)}</p><p className="text-xs text-slate-500">per traveler</p></div>
          <Link href={`/flights/${flight._id}`} className="rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-800 focus:outline-none focus:ring-4 focus:ring-sky-200 sm:mt-4">View flight</Link>
        </div>
      </div>
      {flight.cabins?.length ? <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-600 sm:px-6">{flight.cabins.map((cabin) => <span key={cabin._id} className="capitalize">{cabin.cabinClass.replace('_', ' ')} · {formatPrice(cabin.price, cabin.currency)}</span>)}</div> : null}
    </article>
  );
}
