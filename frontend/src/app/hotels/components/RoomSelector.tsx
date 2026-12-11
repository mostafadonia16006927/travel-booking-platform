'use client';
import { useState } from 'react';
import type { AvailableRoom } from '../lib/types';

interface RoomSelectorProps {
  rooms: AvailableRoom[];
  guests: number;
  nights: number;
  onContinue: (selected: AvailableRoom[]) => void;
}

function money(value: number) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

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
    return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">No rooms are available for these dates. Try different dates.</div>;
  }

  return (
    <div>
      <div className="space-y-4">
        {rooms.map((room) => {
          const isSelected = selectedIds.includes(room.id);
          return (
            <label key={room.id} className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${isSelected ? 'border-teal-500 bg-teal-50' : 'border-slate-200 hover:border-slate-300'}`}>
              <div className="flex items-center gap-4">
                <input type="checkbox" checked={isSelected} onChange={() => toggle(room.id)} className="w-5 h-5 accent-teal-600 rounded" />
                <div>
                  <p className="font-bold text-slate-900">{room.type} · Room {room.name}</p>
                  <p className="text-sm text-slate-500">{room.beds} {room.beds === 1 ? 'bed' : 'beds'} · up to {room.maxOccupancy} guests</p>
                </div>
              </div>
              <div className="mt-4 sm:mt-0 text-left sm:text-right">
                <p className="text-lg font-extrabold text-slate-900">{money(room.pricePerNight)} <span className="text-sm font-medium text-slate-500">/ night</span></p>
                <p className="text-sm font-semibold text-teal-600">{money(room.totalStayPrice)} for {nights} nights</p>
              </div>
            </label>
          );
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-4">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {selected.length} {selected.length === 1 ? 'room' : 'rooms'} selected · capacity {capacity} of {guests} guests
            </p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">Total: {money(total)} <span className="text-base font-medium text-slate-500">EGP</span></p>
          </div>
          <button
            type="button"
            className="w-full sm:w-auto rounded-xl bg-teal-600 px-8 py-3 text-sm font-bold text-white hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={selected.length === 0 || notEnoughCapacity}
            onClick={() => onContinue(selected)}
          >
            Continue to booking
          </button>
        </div>
        {notEnoughCapacity && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
            The selected rooms hold fewer guests than your group. Add another room or choose a larger one.
          </div>
        )}
      </div>
    </div>
  );
}