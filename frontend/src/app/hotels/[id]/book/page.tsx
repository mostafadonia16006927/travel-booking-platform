'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

type Hotel = { _id: string; name: string; city?: string; country?: string };
type AvailableRoom = {
  id: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  nights: number;
  totalStayPrice: number;
};
type RoomGuests = { adults: number; childrenAges: number[] };
type BookingResponse = {
  message?: string;
  booking?: { _id: string; status: string; totalPrice: number; holdExpiresAt: string };
};

function todayString() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
function nightsBetween(checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(`${checkIn}T00:00:00`);
  const b = new Date(`${checkOut}T00:00:00`);
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
}
function messageFromError(error: unknown) {
  const e = error as { response?: { data?: { message?: string | string[] } }; message?: string };
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(', ') : m || e?.message || 'Something went wrong. Please try again.';
}

export default function HotelBookingPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const hotelId = params.id;
  const { user, isLoading: authLoading } = useAuth();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [checkIn, setCheckIn] = useState(search.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(search.get('checkOut') || '');
  const [roomGuests, setRoomGuests] = useState<Record<string, RoomGuests>>({});
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<BookingResponse['booking'] | null>(null);

  const nights = nightsBetween(checkIn, checkOut);
  const selectedRooms = rooms.filter((room) => roomGuests[room.id]);
  const totalPrice = useMemo(
    () => selectedRooms.reduce((sum, room) => sum + room.pricePerNight * nights, 0),
    [selectedRooms, nights],
  );

  useEffect(() => {
    let active = true;
    async function loadHotel() {
      try {
        const response = await api.get(`/hotels/${hotelId}`);
        if (active) setHotel(response.data?.data ?? response.data);
      } catch {
        if (active) setError('Could not load this hotel. Please return to the hotel page and try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (hotelId) loadHotel();
    return () => { active = false; };
  }, [hotelId]);

  useEffect(() => {
    if (checkIn && checkOut && nights > 0) loadAvailableRooms();
    // Initial availability is loaded when the page opens with valid search dates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAvailableRooms() {
    if (!checkIn || !checkOut || nights < 1) {
      setError('Choose a valid check-in and check-out date first.');
      return;
    }
    setSearching(true);
    setError('');
    setSuccess(null);
    try {
      const response = await api.get(`/hotels/${hotelId}/rooms/available`, {
        params: { checkIn, checkOut },
      });
      const data = response.data?.data ?? response.data;
      setRooms(Array.isArray(data) ? data : []);
      setRoomGuests({});
      if (!Array.isArray(data) || data.length === 0) {
        setError('No rooms are available for these dates. Try different dates.');
      }
    } catch (err) {
      setRooms([]);
      setError(messageFromError(err));
    } finally {
      setSearching(false);
    }
  }

  function toggleRoom(roomId: string) {
    setRoomGuests((current) => {
      const next = { ...current };
      if (next[roomId]) delete next[roomId];
      else next[roomId] = { adults: 1, childrenAges: [] };
      return next;
    });
  }

  function updateGuests(roomId: string, update: Partial<RoomGuests>) {
    setRoomGuests((current) => ({
      ...current,
      [roomId]: { ...current[roomId], ...update },
    }));
  }

  async function submitBooking() {
    setError('');
    if (!user) {
      setError('Please sign in before making a hotel reservation.');
      return;
    }
    if (!checkIn || !checkOut || nights < 1) {
      setError('Please choose valid check-in and check-out dates.');
      return;
    }
    if (selectedRooms.length === 0) {
      setError('Select at least one room.');
      return;
    }
    const totalAdults = selectedRooms.reduce((sum, room) => sum + roomGuests[room.id].adults, 0);
    if (totalAdults < 1) {
      setError('Your reservation must include at least one adult.');
      return;
    }
    for (const room of selectedRooms) {
      const guests = roomGuests[room.id];
      if (guests.adults + guests.childrenAges.length < 1) {
        setError(`Room ${room.name} must have at least one guest.`);
        return;
      }
      if (guests.adults + guests.childrenAges.length > room.maxOccupancy) {
        setError(`Room ${room.name} exceeds its maximum occupancy of ${room.maxOccupancy}.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const response = await api.post('/hotel-bookings', {
        hotelId,
        checkIn,
        checkOut,
        rooms: selectedRooms.map((room) => ({
          roomId: room.id,
          adults: roomGuests[room.id].adults,
          childrenAges: roomGuests[room.id].childrenAges,
        })),
      });
      const body = (response.data?.data ?? response.data) as BookingResponse;
      if (!body?.booking?._id) {
        throw new Error('The server response did not include a booking reference.');
      }
      setSuccess(body.booking);
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading || loading) {
    return <main className="mx-auto max-w-4xl p-6 text-gray-600">Loading booking details...</main>;
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <p className="text-sm font-medium text-blue-700">Hotel reservation</p>
        <h1 className="mt-1 text-3xl font-bold text-gray-900">Book {hotel?.name || 'your hotel'}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {hotel?.city}{hotel?.city && hotel?.country ? ', ' : ''}{hotel?.country}
        </p>
      </div>

      {success ? (
        <section className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h2 className="text-xl font-bold text-green-900">Your rooms are on hold</h2>
          <p className="mt-2 text-green-800">
            Reservation {success._id} was created with status <strong>{success.status || 'Pending Payment'}</strong>.
            The rooms are held for 10 minutes while payment is pending.
          </p>
          <p className="mt-2 font-semibold text-green-900">
            Total: {Number(success.totalPrice ?? totalPrice).toLocaleString()} 
          </p>
          {success.holdExpiresAt && (
            <p className="mt-1 text-sm text-green-800">
              Hold expires: {new Date(success.holdExpiresAt).toLocaleString()}
            </p>
          )}
          <p className="mt-4 text-sm text-green-800">
            This step creates the reservation only. Continue through the project payment flow when it is available.
          </p>
        </section>
      ) : (
        <>
          <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">1. Choose your dates</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Check-in
                <input
                  type="date"
                  min={todayString()}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 p-2.5"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Check-out
                <input
                  type="date"
                  min={checkIn || todayString()}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 p-2.5"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={loadAvailableRooms}
              disabled={searching || !checkIn || !checkOut || nights < 1}
              className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {searching ? 'Checking rooms...' : 'Check available rooms'}
            </button>
            {nights > 0 && <p className="mt-2 text-sm text-gray-500">{nights} night(s)</p>}
          </section>

          {rooms.length > 0 && (
            <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">2. Select rooms and assign guests</h2>
              <p className="mt-1 text-sm text-gray-600">
                You can select multiple rooms. Each selected room needs at least one guest, and at least one adult is required overall.
              </p>
              <div className="mt-4 space-y-4">
                {rooms.map((room) => {
                  const selected = Boolean(roomGuests[room.id]);
                  const guests = roomGuests[room.id];
                  return (
                    <div key={room.id} className={`rounded-lg border p-4 ${selected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                      <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" checked={selected} onChange={() => toggleRoom(room.id)} className="mt-1 h-4 w-4" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-gray-900">{room.type} · Room {room.name}</span>
                          <span className="block text-sm text-gray-600">
                            {room.beds} bed(s) · Maximum {room.maxOccupancy} guest(s)
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block font-semibold text-gray-900">{room.pricePerNight.toLocaleString()} / night</span>
                          <span className="block text-sm text-gray-600">{(room.pricePerNight * nights).toLocaleString()} total</span>
                        </span>
                      </label>
                      {selected && guests && (
                        <div className="mt-4 grid gap-4 border-t border-blue-100 pt-4 sm:grid-cols-2">
                          <label className="text-sm font-medium text-gray-700">
                            Adults
                            <input
                              type="number"
                              min={0}
                              max={room.maxOccupancy}
                              value={guests.adults}
                              onChange={(e) => updateGuests(room.id, { adults: Math.max(0, Number(e.target.value)) })}
                              className="mt-1 block w-full rounded-lg border border-gray-300 p-2"
                            />
                          </label>
                          <div>
                            <div className="text-sm font-medium text-gray-700">Children (ages 0–17)</div>
                            {guests.childrenAges.map((age, index) => (
                              <div key={`${room.id}-child-${index}`} className="mt-2 flex gap-2">
                                <input
                                  aria-label={`Child ${index + 1} age`}
                                  type="number"
                                  min={0}
                                  max={17}
                                  value={age}
                                  onChange={(e) => {
                                    const next = [...guests.childrenAges];
                                    next[index] = Math.min(17, Math.max(0, Number(e.target.value)));
                                    updateGuests(room.id, { childrenAges: next });
                                  }}
                                  className="w-full rounded-lg border border-gray-300 p-2"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateGuests(room.id, { childrenAges: guests.childrenAges.filter((_, i) => i !== index) })}
                                  className="rounded-lg border border-gray-300 px-3 text-sm text-red-700"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              disabled={guests.adults + guests.childrenAges.length >= room.maxOccupancy}
                              onClick={() => updateGuests(room.id, { childrenAges: [...guests.childrenAges, 0] })}
                              className="mt-2 text-sm font-semibold text-blue-700 disabled:opacity-40"
                            >
                              + Add child
                            </button>
                          </div>
                          <p className="text-sm text-gray-600 sm:col-span-2">
                            Assigned: {guests.adults + guests.childrenAges.length} / {room.maxOccupancy} guests
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">3. Reservation summary</h2>
            <div className="mt-3 flex justify-between text-sm text-gray-700">
              <span>{selectedRooms.length} room(s) · {nights} night(s)</span>
              <span className="font-semibold">{totalPrice.toLocaleString()}</span>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              The backend checks availability and calculates the final reservation amount when you submit.
            </p>
            {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button
              type="button"
              onClick={submitBooking}
              disabled={submitting || selectedRooms.length === 0 || !user}
              className="mt-5 w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Creating reservation...' : 'Create reservation'}
            </button>
            {!user && <p className="mt-2 text-sm text-amber-700">Sign in to create a reservation.</p>}
          </section>
        </>
      )}
    </main>
  );
}
