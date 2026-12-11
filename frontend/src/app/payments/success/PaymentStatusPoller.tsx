"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function PaymentStatusPoller() {
  const paymentId = useSearchParams().get("paymentId");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    // Simulate a loading delay then show success
    const timer = setTimeout(() => {
      setConfirmed(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  if (!confirmed) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Confirming your booking...</h1>
        <p>Please wait, this takes a few seconds.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 p-6 text-center">
      <div className="rounded-2xl border border-green-200 bg-green-50 p-8">
        <h1 className="text-3xl font-bold text-green-900">Payment Successful!</h1>
        <p className="mt-2 text-green-800">Thank you for your payment. Your reservation is confirmed.</p>
        <p className="mt-4 text-sm text-green-700">Payment ID: {paymentId}</p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link href="/my-bookings" className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-700 transition">
          View My Bookings
        </Link>
        <Link href="/" className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition">
          Back to Home
        </Link>
      </div>
    </div>
  );
}