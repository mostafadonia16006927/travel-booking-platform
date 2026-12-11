"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { retryPayment } from "@/api/payments";
import StripePayment from "@/components/bookings/StripePayment";

function CancelContent() {
  const paymentId = useSearchParams().get("paymentId");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<{ paymentId: string; clientSecret: string } | null>(null);

  const handleRetry = async () => {
    if (!paymentId) return;
    setLoading(true);
    setError("");
    try {
      setRetry(await retryPayment(paymentId));
    } catch (e: unknown) {
      const error = e as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || "Could not retry payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Payment not completed</h1>
      <p>Your booking is not confirmed yet.</p>
      {error && <p className="text-red-600">{error}</p>}

      {retry ? (
        <StripePayment clientSecret={retry.clientSecret} paymentId={retry.paymentId} />
      ) : (
        <div className="flex gap-3">
          {paymentId && (
            <button
              className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
              onClick={handleRetry}
              disabled={loading}
            >
              {loading ? "Preparing..." : "Retry payment"}
            </button>
          )}
          <Link className="rounded border px-4 py-2" href="/flights">
            Back to flights
          </Link>
        </div>
      )}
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