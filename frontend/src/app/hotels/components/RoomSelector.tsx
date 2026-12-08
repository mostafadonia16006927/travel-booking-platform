'use client';

import { useState } from 'react';
import type { AvailableRoom } from '../lib/types';
import styles from './hotels.module.css';

interface RoomSelectorProps {
  /** Rooms of ONE hotel that are free for the chosen dates (GET /hotels/:id/rooms/available). */
  rooms: AvailableRoom[];
  guests: number;
  nights: number;
  /** Called with the chosen rooms when the guest presses the continue button. */
  onContinue: (selected: AvailableRoom[]) => void;
}

function money(value: number) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** Lets the guest pick one or more rooms of the same hotel and shows the combined price and capacity. */
export default function RoomSelector({ rooms, guests, nights, onContinue }: RoomSelectorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const selected = rooms.filter((room) => selectedIds.includes(room.id));
  const total = selected.reduce((sum, room) => sum + room.totalStayPrice, 0);
  const capacity = selected.reduce((sum, room) => sum + room.maxOccupancy, 0);
  const notEnoughCapacity = selected.length > 0 && capacity < guests;

  function toggle(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  if (rooms.length === 0) {
    return <div className={styles.empty}>No rooms are available for these dates. Try different dates.</div>;
  }

  return (
    <div>
      {rooms.map((room) => {
        const isSelected = selectedIds.includes(room.id);
        return (
          <label key={room.id} className={`${styles.roomRow} ${isSelected ? styles.roomRowSelected : ''}`}>
            <input type="checkbox" checked={isSelected} onChange={() => toggle(room.id)} />
            <div className={styles.roomInfo}>
              <div className={styles.roomName}>
                {room.type} &middot; Room {room.name}
              </div>
              <div className={styles.muted}>
                {room.beds} {room.beds === 1 ? 'bed' : 'beds'} &middot; up to {room.maxOccupancy}{' '}
                {room.maxOccupancy === 1 ? 'guest' : 'guests'}
              </div>
            </div>
            <div>
              <div>
                <strong>{money(room.pricePerNight)}</strong> <span className={styles.priceNote}>per night</span>
              </div>
              <div className={styles.muted}>
                {money(room.totalStayPrice)} for {nights} {nights === 1 ? 'night' : 'nights'}
              </div>
            </div>
          </label>
        );
      })}

      <div className={styles.summary}>
        <span>
          {selected.length} {selected.length === 1 ? 'room' : 'rooms'} selected &middot; capacity {capacity} of {guests}{' '}
          {guests === 1 ? 'guest' : 'guests'}
        </span>
        <span className={styles.summaryTotal}>Total: {money(total)}</span>
        {notEnoughCapacity && (
          <div className={`${styles.notice} ${styles.noticeError}`}>
            The selected rooms hold fewer guests than your group. Add another room or choose a larger one.
          </div>
        )}
        <button
          type="button"
          className={styles.button}
          disabled={selected.length === 0 || notEnoughCapacity}
          onClick={() => onContinue(selected)}
        >
          Continue to booking
        </button>
      </div>
    </div>
  );
}
