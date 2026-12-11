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

  const input = "w-full rounded border border-gray-300 p-2 focus:border-blue-500 focus:outline-none";

  return (
    <div className="space-y-4">
      {passengers.map((p, i) => (
        <fieldset key={i} className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          <legend className="px-2 font-semibold text-gray-700">
            Passenger {i + 1}
          </legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2 block text-sm font-medium text-gray-700">
              Full Name
              <input
                className={input}
                value={p.fullName}
                onChange={(e) => update(i, { fullName: e.target.value })}
                placeholder="e.g. John Doe"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Date of Birth
              <input
                type="date"
                className={input}
                value={p.dateOfBirth}
                onChange={(e) => update(i, { dateOfBirth: e.target.value })}
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Passport / ID Number
              <input
                className={input}
                value={p.passportOrIdNumber}
                onChange={(e) => update(i, { passportOrIdNumber: e.target.value })}
                placeholder="e.g. A1234567"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Extra Baggage (pieces)
              <input
                type="number"
                min={0}
                max={5}
                className={input}
                value={p.extraBaggage?.bags ?? 0}
                onChange={(e) =>
                  update(i, { 
                    extraBaggage: { 
                      bags: Math.max(0, Number(e.target.value) || 0),
                      weightPerBagKg: 20 // Default weight for each extra bag
                    } 
                  })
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