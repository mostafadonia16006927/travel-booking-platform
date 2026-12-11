'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  changeAvailability,
  createHotel,
  createRoom,
  deleteRoom,
  getErrorMessage,
  getErrorStatus,
  getRoomStatuses,
  listAllHotels,
  listRooms,
  setRoomActive,
} from '../../hotels/lib/hotels-api';
import type {
  AdminHotel,
  AdminRoom,
  AvailabilityAction,
  PageMeta,
  RoomStatus,
} from '../../hotels/lib/types';
import { useDialog } from '@/context/DialogContext';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

const ACTION_LABELS: Record<AvailabilityAction, string> = {
  ADD: 'Add a bookable date range',
  BLOCK: 'Block dates',
  UNBLOCK: 'Remove a blocked range (exact dates)',
  REMOVE_AVAILABLE: 'Remove a bookable range (exact dates)',
};

function splitList(text: string): string[] {
  return text.split(',').map((item) => item.trim()).filter(Boolean);
}

const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100";
const labelClass = "flex flex-col gap-1 text-sm font-medium text-slate-700";
const btnPrimary = "rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 transition";
const btnSecondary = "rounded-lg bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 transition";
const btnDanger = "rounded-lg bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 transition";

export default function AdminHotels() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [notice, setNotice] = useState<Notice>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  // ---- hotels list
  const [hotels, setHotels] = useState<AdminHotel[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);

  // ---- selected hotel
  const [hotelId, setHotelId] = useState('');
  const [manualId, setManualId] = useState('');
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);

  // ---- create hotel form
  const [hName, setHName] = useState('');
  const [hAddress, setHAddress] = useState('');
  const [hCity, setHCity] = useState('');
  const [hCountry, setHCountry] = useState('');
  const [hDescription, setHDescription] = useState('');
  const [hStars, setHStars] = useState('3');
  const [hAmenities, setHAmenities] = useState('');
  const [hPhotos, setHPhotos] = useState('');

  // ---- add room form
  const [rName, setRName] = useState('');
  const [rType, setRType] = useState('');
  const [rBeds, setRBeds] = useState('1');
  const [rOccupancy, setROccupancy] = useState('2');
  const [rPrice, setRPrice] = useState('');

  // ---- availability form
  const [aRoomId, setARoomId] = useState('');
  const [aAction, setAAction] = useState<AvailabilityAction>('ADD');
  const [aStart, setAStart] = useState('');
  const [aEnd, setAEnd] = useState('');

  // ---- room status check
  const [sFrom, setSFrom] = useState('');
  const [sTo, setSTo] = useState('');
  const [statuses, setStatuses] = useState<RoomStatus[] | null>(null);

  const [busy, setBusy] = useState(false);
  const { confirmDialog } = useDialog();

  const fail = useCallback((err: unknown) => {
    const status = getErrorStatus(err);
    if (status === 401) setNeedsLogin(true);
    setNotice({ kind: 'error', text: getErrorMessage(err) });
  }, []);

  const loadHotels = useCallback(
    async (pageNumber: number) => {
      setListLoading(true);
      try {
        const result = await listAllHotels(pageNumber);
        setHotels(result.data || []);
        setMeta(result.meta || null);
        setNeedsLogin(false);
      } catch (err) {
        fail(err);
      } finally {
        setListLoading(false);
      }
    },
    [fail],
  );

  const loadRooms = useCallback(
    async (id: string) => {
      setRoomsLoading(true);
      try {
        const result = await listRooms(id);
        setRooms(result || []);
        setARoomId((current) => (result?.some((room) => room._id === current) ? current : result?.[0]?._id ?? ''));
      } catch (err) {
        setRooms([]);
        fail(err);
      } finally {
        setRoomsLoading(false);
      }
    },
    [fail],
  );

  useEffect(() => {
    void (async () => {
      await loadHotels(page);
    })();
  }, [page, loadHotels]);

  useEffect(() => {
    const init = async () => {
      setStatuses(null);
      if (hotelId) {
        await loadRooms(hotelId);
      } else {
        setRooms([]);
      }
    };
    void init();
  }, [hotelId, loadRooms]);

  async function handleCreateHotel(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    const photos = splitList(hPhotos);
    if (photos.length > 5) return setNotice({ kind: 'error', text: 'A hotel can have at most 5 photos.' });
    setBusy(true);
    try {
      const created = await createHotel({
        name: hName.trim(),
        address: hAddress.trim(),
        city: hCity.trim(),
        country: hCountry.trim(),
        description: hDescription.trim() || undefined,
        starClass: Number(hStars),
        amenities: splitList(hAmenities),
        photos,
      });
      setNotice({ kind: 'ok', text: `Hotel "${created.name}" was created.` });
      setHName(''); setHAddress(''); setHCity(''); setHCountry(''); setHDescription(''); setHAmenities(''); setHPhotos('');
      setPage(1);
      await loadHotels(1);
      setHotelId(created._id);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddRoom(event: FormEvent) {
    event.preventDefault();
    if (!hotelId) return;
    setNotice(null);
    setBusy(true);
    try {
      const created = await createRoom(hotelId, {
        name: rName.trim(),
        type: rType.trim(),
        beds: Number(rBeds),
        maxOccupancy: Number(rOccupancy),
        pricePerNight: Number(rPrice),
      });
      setNotice({ kind: 'ok', text: `Room ${created.name} was added.` });
      setRName(''); setRType(''); setRPrice('');
      await loadRooms(hotelId);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRoom(room: AdminRoom) {
    setNotice(null);
    setBusy(true);
    try {
      await setRoomActive(hotelId, room._id, !room.isActive);
      setNotice({ kind: 'ok', text: `Room ${room.name} was ${room.isActive ? 'deactivated' : 'activated'}.` });
      await loadRooms(hotelId);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRoom(room: AdminRoom) {
      const ok = await confirmDialog(`Delete room ${room.name}? This cannot be undone.`, {
      title: 'Delete room',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setNotice(null);
    setBusy(true);
    try {
      await deleteRoom(hotelId, room._id);
      setNotice({ kind: 'ok', text: `Room ${room.name} was deleted.` });
      await loadRooms(hotelId);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleAvailability(event: FormEvent) {
    event.preventDefault();
    if (!hotelId || !aRoomId) return setNotice({ kind: 'error', text: 'Choose a room first.' });
    if (!aStart || !aEnd) return setNotice({ kind: 'error', text: 'Choose a start and an end date.' });
    if (aEnd <= aStart) return setNotice({ kind: 'error', text: 'The end date must be after the start date.' });
    if (aAction !== 'ADD') {
      const ok = await confirmDialog(`${ACTION_LABELS[aAction]}: ${aStart} to ${aEnd}. Continue?`, {
        title: 'Change availability',
        confirmLabel: 'Continue',
      });
      if (!ok) return;
    }
    setNotice(null);
    setBusy(true);
    try {
      await changeAvailability(hotelId, aRoomId, aAction, aStart, aEnd);
      setNotice({ kind: 'ok', text: 'Availability updated.' });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleStatuses(event: FormEvent) {
    event.preventDefault();
    if (!hotelId) return;
    if (!sFrom || !sTo || sTo <= sFrom) return setNotice({ kind: 'error', text: 'Choose a valid date range (end after start).' });
    setNotice(null);
    setBusy(true);
    try {
      setStatuses(await getRoomStatuses(hotelId, sFrom, sTo));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  const selectedHotel = hotels?.find((hotel) => hotel._id === hotelId) ?? null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Hotels Administration</h1>
        <p className="text-slate-500">Create hotels, add rooms, and control availability.</p>
      </div>

      {needsLogin && (
        <div className="rounded-lg bg-blue-50 p-4 text-blue-800 border border-blue-200">
          You need to be logged in as an administrator.
        </div>
      )}
      {notice && (
        <div className={`rounded-lg p-4 border ${notice.kind === 'ok' ? 'bg-green-50 text-green-800 border-green-200' : 'bg-red-50 text-red-800 border-red-200'}`}>
          {notice.text}
        </div>
      )}

      {/* Hotels List */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4">All Hotels</h2>
        {listLoading ? (
          <p className="text-slate-500">Loading hotels...</p>
        ) : !hotels || hotels.length === 0 ? (
          <p className="text-slate-500">No hotels yet. Create the first one below.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Stars</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hotels.map((hotel) => (
                  <tr key={hotel._id} className={hotel._id === hotelId ? 'bg-teal-50' : ''}>
                    <td className="px-4 py-4 font-medium text-slate-900">{hotel.name}</td>
                    <td className="px-4 py-4">{hotel.city}, {hotel.country}</td>
                    <td className="px-4 py-4">{hotel.starClass} ⭐</td>
                    <td className="px-4 py-4">{hotel.isActive ? 'Active' : 'Deactivated'}</td>
                    <td className="px-4 py-4 text-right">
                      <button onClick={() => setHotelId(hotel._id)} className="text-teal-600 font-semibold hover:underline">
                        Manage Rooms
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create Hotel (Admin Only) */}
      {isAdmin && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Create a New Hotel</h2>
          <form className="grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={handleCreateHotel}>
            <label className={labelClass}>Name<input required value={hName} onChange={(e) => setHName(e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Address<input required value={hAddress} onChange={(e) => setHAddress(e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>City<input required value={hCity} onChange={(e) => setHCity(e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Country<input required value={hCountry} onChange={(e) => setHCountry(e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Star Class
              <select value={hStars} onChange={(e) => setHStars(e.target.value)} className={inputClass}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className={labelClass}>Amenities<input value={hAmenities} onChange={(e) => setHAmenities(e.target.value)} placeholder="WiFi, Pool" className={inputClass} /></label>
            <label className={`${labelClass} md:col-span-3`}>Description<textarea value={hDescription} onChange={(e) => setHDescription(e.target.value)} className={inputClass} rows={2} /></label>
            <div className="md:col-span-3">
              <button type="submit" disabled={busy} className={btnPrimary}>Create Hotel</button>
            </div>
          </form>
        </section>
      )}

      {/* Selected Hotel & Rooms */}
      {hotelId && (
        <>
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Rooms of {selectedHotel ? selectedHotel.name : `Hotel ${hotelId}`}
            </h2>
            {roomsLoading ? (
              <p className="text-slate-500">Loading rooms...</p>
            ) : !rooms || rooms.length === 0 ? (
              <p className="text-slate-500 mb-4">This hotel has no rooms yet.</p>
            ) : (
              <div className="overflow-x-auto mb-8">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Room</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Beds</th>
                      <th className="px-4 py-3 font-semibold">Max Guests</th>
                      <th className="px-4 py-3 font-semibold">Price/Night</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rooms.map((room) => (
                      <tr key={room._id}>
                        <td className="px-4 py-4 font-medium text-slate-900">{room.name}</td>
                        <td className="px-4 py-4">{room.type}</td>
                        <td className="px-4 py-4">{room.beds}</td>
                        <td className="px-4 py-4">{room.maxOccupancy}</td>
                        <td className="px-4 py-4">{room.pricePerNight}</td>
                        <td className="px-4 py-4">{room.isActive ? 'Active' : 'Deactivated'}</td>
                        <td className="px-4 py-4 text-right space-x-2">
                          <button onClick={() => handleToggleRoom(room)} disabled={busy} className={`${btnSecondary} !px-3 !py-1 text-xs`}>
                            {room.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button onClick={() => handleDeleteRoom(room)} disabled={busy} className={`${btnDanger} !px-3 !py-1 text-xs`}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-4">Add a New Room</h3>
            <form className="grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={handleAddRoom}>
              <label className={labelClass}>Room Name<input required value={rName} onChange={(e) => setRName(e.target.value)} className={inputClass} placeholder="101" /></label>
              <label className={labelClass}>Type<input required value={rType} onChange={(e) => setRType(e.target.value)} className={inputClass} placeholder="Double" /></label>
              <label className={labelClass}>Beds<input required type="number" min={1} value={rBeds} onChange={(e) => setRBeds(e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Max Guests<input required type="number" min={1} value={rOccupancy} onChange={(e) => setROccupancy(e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>Price/Night<input required type="number" min={0.01} step="0.01" value={rPrice} onChange={(e) => setRPrice(e.target.value)} className={inputClass} /></label>
              <div className="flex items-end">
                <button type="submit" disabled={busy} className={btnPrimary}>Add Room</button>
              </div>
            </form>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Room Availability</h2>
            <form className="grid grid-cols-1 md:grid-cols-4 gap-4" onSubmit={handleAvailability}>
              <label className={labelClass}>Room
                <select value={aRoomId} onChange={(e) => setARoomId(e.target.value)} className={inputClass}>
                  {(!rooms || rooms.length === 0) && <option value="">No rooms available</option>}
                  {rooms?.map((room) => <option key={room._id} value={room._id}>{room.name}</option>)}
                </select>
              </label>
              <label className={labelClass}>Action
                <select value={aAction} onChange={(e) => setAAction(e.target.value as AvailabilityAction)} className={inputClass}>
                  {(Object.keys(ACTION_LABELS) as AvailabilityAction[]).map((key) => <option key={key} value={key}>{ACTION_LABELS[key]}</option>)}
                </select>
              </label>
              <label className={labelClass}>Start Date<input type="date" value={aStart} onChange={(e) => setAStart(e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>End Date<input type="date" value={aEnd} min={aStart} onChange={(e) => setAEnd(e.target.value)} className={inputClass} /></label>
              <div className="md:col-span-4">
                <button type="submit" disabled={busy || !rooms || rooms.length === 0} className={btnPrimary}>Apply Availability</button>
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}