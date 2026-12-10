"use client";
import { useEffect, useState } from "react";
import { acceptPolicies, getPolicies } from "@/api/bookingPolicies";

interface Props {
  bookingId: string;
  onAccepted: () => void;
}

const show = (v: unknown) =>
  typeof v === "string" ? v : JSON.stringify(v, null, 2);

export default function PolicyAcceptance({ bookingId, onAccepted }: Props) {
  const [policies, setPolicies] = useState<any>(null);
  const [checked, setChecked] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getPolicies(bookingId)
      .then(setPolicies)
      .catch(() => setError("Could not load policies."))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handleChange = async (value: boolean) => {
    setChecked(value);
    if (!value) return;
    try {
      await acceptPolicies(bookingId);
      setAccepted(true);
      onAccepted();
    } catch (e: any) {
      setChecked(false);
      setError(e?.response?.data?.message || "Could not record acceptance.");
    }
  };

  if (loading) return <p>Loading policies...</p>;

  return (
    <div className="space-y-3 rounded border p-4">
      <h2 className="text-lg font-semibold">Policies</h2>
      {policies && (
        <>
          {policies.cancellationPolicy && (
            <div>
              <h3 className="font-medium">Cancellation</h3>
              <pre className="whitespace-pre-wrap text-sm">{show(policies.cancellationPolicy)}</pre>
            </div>
          )}
          {policies.baggagePolicy && (
            <div>
              <h3 className="font-medium">Baggage</h3>
              <pre className="whitespace-pre-wrap text-sm">{show(policies.baggagePolicy)}</pre>
            </div>
          )}
        </>
      )}
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          disabled={accepted}
          onChange={(e) => handleChange(e.target.checked)}
        />
        I have read and accept the policies
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}