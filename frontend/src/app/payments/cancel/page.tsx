"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { retryPayment } from "@/api/payments";

function CancelContent() {
  const paymentId = useSearchParams().get("paymentId"); // adjust to Swagger
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const retry = async () => {
    if (!paymentId) return;
    setLoading(true);
    setError("");
    try {
      await retryPayment(paymentId);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not retry payment.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Payment not completed</h1>
      <p>Your booking is not confirmed yet.</p>
      {error && <p className="text-red-600">{error}</p>}
      <div className="flex gap-3">
        {paymentId && (
          <button
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            onClick={retry}
            disabled={loading}
          >
            {loading ? "Redirecting..." : "Retry payment"}
          </button>
        )}
        <Link className="rounded border px-4 py-2" href="/flights">
          Back to flights
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <CancelContent />
    </Suspense>
  );
}