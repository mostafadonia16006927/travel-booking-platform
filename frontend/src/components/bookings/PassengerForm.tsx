"use client";
import { Passenger } from "@/types/booking";

interface Props {
  passengers: Passenger[];
  onChange: (passengers: Passenger[]) => void;
  errors?: Record<number, string>;
}

export default function PassengerForm({ passengers, onChange, errors = {} }: Props) {
  const update = (i: number, patch: Partial<Passenger>) =>
    onChange(passengers.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const input = "w-full rounded border p-2";

  return (
    <div className="space-y-4">
      {passengers.map((p, i) => (
        <fieldset key={i} className="space-y-3 rounded border p-4">
          <legend className="px-2 font-semibold">
            Passenger {i + 1} ({p.type})
          </legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              First name
              <input
                className={input}
                value={p.firstName}
                onChange={(e) => update(i, { firstName: e.target.value })}
              />
            </label>
            <label>
              Last name
              <input
                className={input}
                value={p.lastName}
                onChange={(e) => update(i, { lastName: e.target.value })}
              />
            </label>
            <label>
              Date of birth
              <input
                type="date"
                className={input}
                value={p.dateOfBirth}
                onChange={(e) => update(i, { dateOfBirth: e.target.value })}
              />
            </label>
            <label>
              Extra baggage (pieces)
              <input
                type="number"
                min={0}
                max={5}
                className={input}
                value={p.extraBaggage}
                onChange={(e) =>
                  update(i, { extraBaggage: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </label>
          </div>

          {errors[i] && <p className="text-sm text-red-600">{errors[i]}</p>}
        </fieldset>
      ))}
    </div>
  );
}