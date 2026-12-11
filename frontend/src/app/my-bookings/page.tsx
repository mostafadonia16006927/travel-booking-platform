'use client';

import { useEffect, useState } from 'react';
import { api } from '@/api/axios';
import Link from 'next/link';

interface Booking {
  _id: string;
  reference?: string;
  status: string;
  totalAmount?: number;
  totalPrice?: number;
  checkIn?: string;
  checkOut?: string;
  segments?: { flightId?: { flightNumber?: string } }[];
}

export default function MyBookingsPage() {
  const [flights, setFlights] = useState<Booking[]>([]);
  const [hotels, setHotels] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const [flightRes, hotelRes] = await Promise.all([
        api.get('/flight-bookings').catch(() => ({ data: [] })),
        api.get('/hotel-bookings').catch(() => ({ data: {} })),
      ]);
      
      const flightData = Array.isArray(flightRes.data) ? flightRes.data : (flightRes.data?.items || []);
      
      const hotelGroups = hotelRes.data || {};
      const hotelData = [
        ...(hotelGroups.upcoming || []),
        ...(hotelGroups.past || []),
        ...(hotelGroups.cancelled || []),
        ...(hotelGroups.pendingPayment || []),
      ];
      
      setFlights(flightData);
      setHotels(hotelData);
    } catch {
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      await fetchBookings();
    };
    void load();
  }, []);

    const cancelFlight = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this flight?')) return;
    try {
      await api.post(`/flight-bookings/${id}/cancel`);
      alert('Flight cancelled and refund processed successfully');
      await fetchBookings(); // <-- This refreshes the list
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      alert(e.response?.data?.message || 'Failed to cancel flight');
    }
  };

 

  const cancelHotel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this hotel reservation?')) return;
    try {
      await api.post(`/hotel-bookings/${id}/cancel`);
      alert('Hotel cancelled successfully');
      await fetchBookings();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      alert(e.response?.data?.message || 'Failed to cancel hotel');
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500">Loading your bookings...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">My Bookings</h1>
        <p className="text-slate-500">View and manage your flight and hotel reservations.</p>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-4 text-red-700 border border-red-200">{error}</div>}

      {/* Flights Section */}
      <section>
        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">✈️ Flight Bookings</h2>
        {flights.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            No flight bookings found. <Link href="/flights" className="text-teal-600 font-semibold hover:underline">Book a flight</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {flights.map((b) => (
              <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <p className="font-bold text-lg text-slate-900">Flight {b.segments?.[0]?.flightId?.flightNumber || 'Booking'}</p>
                  <p className="text-sm text-slate-500">Reference: {b.reference || b._id}</p>
                  <p className="text-sm text-slate-500">Status: <span className="font-semibold text-teal-600">{b.status}</span></p>
                  <p className="text-sm text-slate-500">Total: {b.totalAmount || b.totalPrice} EGP</p>
                </div>
                {b.status !== 'CANCELLED' && b.status !== 'Cancelled' && (
                  <button onClick={() => cancelFlight(b._id)} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100">
                    Cancel Flight
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Hotels Section */}
      <section>
        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">🏨 Hotel Bookings</h2>
        {hotels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            No hotel bookings found. <Link href="/hotels" className="text-teal-600 font-semibold hover:underline">Book a hotel</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {hotels.map((b) => (
              <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <p className="font-bold text-lg text-slate-900">Hotel Reservation</p>
                  <p className="text-sm text-slate-500">Reference: {b.reference || b._id}</p>
                  {b.checkIn && b.checkOut && (
                    <p className="text-sm text-slate-500">Check-in: {new Date(b.checkIn).toLocaleDateString()} - Check-out: {new Date(b.checkOut).toLocaleDateString()}</p>
                  )}
                  <p className="text-sm text-slate-500">Status: <span className="font-semibold text-teal-600">{b.status}</span></p>
                  <p className="text-sm text-slate-500">Total: {b.totalPrice} EGP</p>
                </div>
                {b.status !== 'Cancelled' && b.status !== 'CANCELLED' && b.status !== 'Completed' && b.status !== 'COMPLETED' && (
                  <button onClick={() => cancelHotel(b._id)} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100">
                    Cancel Hotel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}