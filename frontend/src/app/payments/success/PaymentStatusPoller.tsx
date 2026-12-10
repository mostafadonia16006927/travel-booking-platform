"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/api/axios";
import { getPayment } from "@/api/payments";
import { getFlightBooking } from "@/api/flightBookings";
import PriceSummary from "@/components/bookings/PriceSummary";
import { FlightBooking, Payment } from "@/types/booking";

const MAX_TRIES = 15; // about 30 seconds

export default function PaymentStatusPoller() {
  const paymentId = useSearchParams().get("paymentId"); // adjust to what Stripe returns
  const [payment, setPayment] = useState<Payment | null>(null);
  const [booking, setBooking] = useState<FlightBooking | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!paymentId) {
      setError("Missing payment information.");
      return;
    }
    let tries = 0;
    let stopped = false;

    const poll = async () => {
      try {
        const p = await getPayment(paymentId);
        if (stopped) return;
        setPayment(p);
        const b = await getFlightBooking(p.bookingId);
        if (stopped) return;
        setBooking(b);
        const done =
          b.status.toLowerCase() === "confirmed" ||
          ["failed", "expired"].includes(p.status.toLowerCase());
        if (done) return;
      } catch {
        if (!stopped) setError("Could not load payment status.");
        return;
      }
      if (++tries >= MAX_TRIES) return setTimedOut(true);
      setTimeout(poll, 2000);
    };
    poll();
    return () => {
      stopped = true;
    };
  }, [paymentId]);

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!payment || !booking) return <p className="p-6">Checking your payment...</p>;

  const status = booking.status.toLowerCase();
  const pstatus = payment.status.toLowerCase();

  if (pstatus === "failed" || pstatus === "expired") {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">Payment {pstatus}</h1>
        <p>Your booking is not confirmed.</p>
        <Link className="text-blue-600 underline" href={`/payments/cancel?paymentId=${payment._id}`}>
          Try again
        </Link>
      </div>
    );
  }

  if (status !== "confirmed") {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">
          {timedOut ? "Still processing" : "Confirming your booking..."}
        </h1>
        <p>
          {timedOut
            ? "Confirmation is taking longer than usual. Check My Bookings in a moment."
            : "Please wait, this takes a few seconds."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Booking confirmed</h1>
      <p>
        Reference: <strong>{booking.reference}</strong>
      </p>
      <PriceSummary booking={booking} />
      <a
        className="inline-block rounded bg-blue-600 px-4 py-2 text-white"
        href={`${api.defaults.baseURL}/flight-bookings/${booking._id}/e-ticket`}
        target="_blank"
        rel="noreferrer"
      >
        Download e-ticket
      </a>
    </div>
  );
}