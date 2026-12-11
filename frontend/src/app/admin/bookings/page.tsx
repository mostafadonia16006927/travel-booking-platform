'use client';

import { useEffect, useState } from 'react';
import { api } from '@/api/axios';

interface FlightBooking {
  _id: string;
  reference?: string;
  status: string;
  totalAmount?: number;
  totalPrice?: number;
}

interface HotelBooking {
  _id: string;
  reference?: string;
  status: string;
  totalPrice?: number;
}

interface BookingData {
  flightBookings: FlightBooking[];
  hotelBookings: HotelBooking[];
}

export default function AdminBookingsPage() {
  const [data, setData] = useState<BookingData>({ flightBookings: [], hotelBookings: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/admin/bookings');
        setData({
          flightBookings: res.data.flightBookings || [],
          hotelBookings: res.data.hotelBookings || [],
        });
      } catch {
        alert('Failed to load bookings');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-500">Loading bookings...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-bold text-slate-900">All Platform Bookings</h1>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Flight Bookings</h2>
        {data.flightBookings.length === 0 ? (
          <p className="text-slate-500">No flight bookings found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3 font-semibold">Reference</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.flightBookings.map((b) => (
                  <tr key={b._id}>
                    <td className="p-3 font-medium text-slate-900">{b.reference || b._id}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{b.status}</span>
                    </td>
                    <td className="p-3">{b.totalAmount || b.totalPrice || 0} EGP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Hotel Bookings</h2>
        {data.hotelBookings.length === 0 ? (
          <p className="text-slate-500">No hotel bookings found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3 font-semibold">Reference</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.hotelBookings.map((b) => (
                  <tr key={b._id}>
                    <td className="p-3 font-medium text-slate-900">{b.reference || b._id}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{b.status}</span>
                    </td>
                    <td className="p-3">{b.totalPrice || 0} EGP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}