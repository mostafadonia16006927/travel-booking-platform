'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import styles from '../../hotels/components/hotels.module.css';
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

export default function AdminHotels() {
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

  /** Shows errors in one place; 401/403 means the visitor is not logged in as an admin. */
  const fail = useCallback((err: unknown) => {
    const status = getErrorStatus(err);
    if (status === 401 || status === 403) setNeedsLogin(true);
    setNotice({ kind: 'error', text: getErrorMessage(err) });
  }, []);

  const loadHotels = useCallback(
    async (pageNumber: number) => {
      setListLoading(true);
      try {
        const result = await listAllHotels(pageNumber);
        setHotels(result.data);
        setMeta(result.meta);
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
        setRooms(result);
        setARoomId((current) => (result.some((room) => room._id === current) ? current : result[0]?._id ?? ''));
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
    loadHotels(page);
  }, [page, loadHotels]);

  useEffect(() => {
    setStatuses(null);
    if (hotelId) loadRooms(hotelId);
    else setRooms([]);
  }, [hotelId, loadRooms]);

  // ------------------------------------------------------------------ actions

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
      setNotice({ kind: 'ok', text: `Hotel "${created.name}" was created. Its id is ${created._id}.` });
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
    if (!window.confirm(`Delete room ${room.name}? This cannot be undone.`)) return;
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
    if (aAction !== 'ADD' && !window.confirm(`${ACTION_LABELS[aAction]}: ${aStart} to ${aEnd}. Continue?`)) return;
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

  const selectedHotel = hotels.find((hotel) => hotel._id === hotelId);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Hotels administration</h1>
      <p className={styles.subtitle}>Create hotels, add their rooms and control when rooms can be booked.</p>

      {needsLogin && (
        <div className={`${styles.notice} ${styles.noticeInfo}`}>
          You need to be logged in as an administrator to use this page.
        </div>
      )}
      {notice && (
        <div className={`${styles.notice} ${notice.kind === 'ok' ? styles.noticeOk : styles.noticeError}`}>{notice.text}</div>
      )}

      {/* ----------------------------------------------------------- hotel list */}
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>All hotels</h2>
        {listLoading ? (
          <div className={styles.empty}>Loading hotels&hellip;</div>
        ) : hotels.length === 0 ? (
          <div className={styles.empty}>No hotels yet. Create the first one below.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className={styles.table}>
              <thead>
                <tr><th>Name</th><th>Location</th><th>Stars</th><th>Rating</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {hotels.map((hotel) => (
                  <tr key={hotel._id} className={hotel._id === hotelId ? styles.rowSelected : ''}>
                    <td>{hotel.name}</td>
                    <td>{hotel.city}, {hotel.country}</td>
                    <td>{hotel.starClass}</td>
                    <td>{hotel.ratingsCount > 0 ? hotel.averageRating.toFixed(1) : '-'}</td>
                    <td>{hotel.isActive ? 'Active' : 'Deactivated'}</td>
                    <td>
                      <button type="button" className={`${styles.button} ${styles.small}`} onClick={() => setHotelId(hotel._id)}>
                        Manage rooms
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {meta && meta.totalPages > 1 && (
          <div className={styles.pager}>
            <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {meta.page} of {meta.totalPages}</span>
            <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
        <form
          className={styles.form}
          style={{ marginTop: 16 }}
          onSubmit={(event) => { event.preventDefault(); setHotelId(manualId.trim()); }}
        >
          <label className={styles.field}>
            Or manage a hotel by its id
            <input value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder="paste a hotel id" />
          </label>
          <div className={styles.actions}>
            <button type="submit" className={`${styles.button} ${styles.buttonSecondary}`} disabled={!manualId.trim()}>Open</button>
          </div>
        </form>
      </section>

      {/* -------------------------------------------------------- create hotel */}
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>Create a hotel</h2>
        <form className={styles.form} onSubmit={handleCreateHotel}>
          <label className={styles.field}>Name<input required maxLength={120} value={hName} onChange={(e) => setHName(e.target.value)} /></label>
          <label className={styles.field}>Address<input required value={hAddress} onChange={(e) => setHAddress(e.target.value)} /></label>
          <label className={styles.field}>City<input required value={hCity} onChange={(e) => setHCity(e.target.value)} /></label>
          <label className={styles.field}>Country<input required value={hCountry} onChange={(e) => setHCountry(e.target.value)} /></label>
          <label className={styles.field}>
            Star class
            <select value={hStars} onChange={(e) => setHStars(e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className={styles.field}>Amenities (comma separated)<input value={hAmenities} onChange={(e) => setHAmenities(e.target.value)} placeholder="WiFi, Pool, Parking" /></label>
          <label className={`${styles.field} ${styles.wide}`}>Photo URLs (comma separated, max 5)<input value={hPhotos} onChange={(e) => setHPhotos(e.target.value)} placeholder="https://..., https://..." /></label>
          <label className={`${styles.field} ${styles.wide}`}>Description<textarea value={hDescription} onChange={(e) => setHDescription(e.target.value)} /></label>
          <div className={styles.actions}>
            <button type="submit" className={styles.button} disabled={busy}>Create hotel</button>
          </div>
        </form>
      </section>

      {/* ---------------------------------------------------- selected hotel */}
      {hotelId ? (
        <>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>
              Rooms of {selectedHotel ? selectedHotel.name : `hotel ${hotelId}`}
            </h2>
            {roomsLoading ? (
              <div className={styles.empty}>Loading rooms&hellip;</div>
            ) : rooms.length === 0 ? (
              <div className={styles.empty}>This hotel has no rooms yet.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Room</th><th>Type</th><th>Beds</th><th>Max guests</th><th>Price / night</th><th>Status</th><th /></tr>
                  </thead>
                  <tbody>
                    {rooms.map((room) => (
                      <tr key={room._id}>
                        <td>{room.name}</td>
                        <td>{room.type}</td>
                        <td>{room.beds}</td>
                        <td>{room.maxOccupancy}</td>
                        <td>{room.pricePerNight}</td>
                        <td>{room.isActive ? 'Active' : 'Deactivated'}</td>
                        <td>
                          <div className={styles.actions}>
                            <button type="button" className={`${styles.button} ${styles.buttonSecondary} ${styles.small}`} disabled={busy} onClick={() => handleToggleRoom(room)}>
                              {room.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button type="button" className={`${styles.button} ${styles.buttonDanger} ${styles.small}`} disabled={busy} onClick={() => handleDeleteRoom(room)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 style={{ margin: '20px 0 8px' }}>Add a room</h3>
            <form className={styles.form} onSubmit={handleAddRoom}>
              <label className={styles.field}>Room number / name<input required value={rName} onChange={(e) => setRName(e.target.value)} placeholder="101" /></label>
              <label className={styles.field}>Type<input required value={rType} onChange={(e) => setRType(e.target.value)} placeholder="Double" /></label>
              <label className={styles.field}>Beds<input required type="number" min={1} value={rBeds} onChange={(e) => setRBeds(e.target.value)} /></label>
              <label className={styles.field}>Max guests<input required type="number" min={1} value={rOccupancy} onChange={(e) => setROccupancy(e.target.value)} /></label>
              <label className={styles.field}>Price per night<input required type="number" min={0.01} step="0.01" value={rPrice} onChange={(e) => setRPrice(e.target.value)} /></label>
              <div className={styles.actions}>
                <button type="submit" className={styles.button} disabled={busy}>Add room</button>
              </div>
            </form>
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Room availability</h2>
            <p className={styles.muted}>
              Dates work like check-in and check-out: the end date is the check-out day, so 1 Dec to 5 Dec covers 4 nights.
              Rooms can only be booked inside a bookable date range.
            </p>
            <form className={styles.form} onSubmit={handleAvailability}>
              <label className={styles.field}>
                Room
                <select value={aRoomId} onChange={(e) => setARoomId(e.target.value)}>
                  {rooms.length === 0 && <option value="">No rooms</option>}
                  {rooms.map((room) => <option key={room._id} value={room._id}>{room.name} ({room.type})</option>)}
                </select>
              </label>
              <label className={styles.field}>
                Action
                <select value={aAction} onChange={(e) => setAAction(e.target.value as AvailabilityAction)}>
                  {(Object.keys(ACTION_LABELS) as AvailabilityAction[]).map((key) => (
                    <option key={key} value={key}>{ACTION_LABELS[key]}</option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>Start date<input type="date" value={aStart} onChange={(e) => setAStart(e.target.value)} /></label>
              <label className={styles.field}>End date<input type="date" value={aEnd} min={aStart} onChange={(e) => setAEnd(e.target.value)} /></label>
              <div className={styles.actions}>
                <button type="submit" className={styles.button} disabled={busy || rooms.length === 0}>Apply</button>
              </div>
            </form>
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Check room status</h2>
            <form className={styles.form} onSubmit={handleStatuses}>
              <label className={styles.field}>From<input type="date" value={sFrom} onChange={(e) => setSFrom(e.target.value)} /></label>
              <label className={styles.field}>To<input type="date" value={sTo} min={sFrom} onChange={(e) => setSTo(e.target.value)} /></label>
              <div className={styles.actions}>
                <button type="submit" className={`${styles.button} ${styles.buttonSecondary}`} disabled={busy}>Show status</button>
              </div>
            </form>
            {statuses && (
              <div style={{ overflowX: 'auto', marginTop: 12 }}>
                <table className={styles.table}>
                  <thead><tr><th>Room</th><th>Type</th><th>Status</th><th>Reservations</th></tr></thead>
                  <tbody>
                    {statuses.map((row) => (
                      <tr key={row.roomId}>
                        <td>{row.name}</td>
                        <td>{row.type}</td>
                        <td>{row.status}{row.isActive ? '' : ' (deactivated)'}</td>
                        <td>{row.bookedReferences.filter(Boolean).join(', ') || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className={`${styles.notice} ${styles.noticeInfo}`}>
          Choose a hotel from the list above (Manage rooms) to add rooms and set availability.
        </div>
      )}
    </div>
  );
}
