"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createFlightBooking, holdSeats } from "@/api/flightBookings";
import { createPayment } from "@/api/payments";
import HoldTimer from "@/components/bookings/HoldTimer";
import PassengerForm from "@/components/bookings/PassengerForm";
import PriceSummary from "@/components/bookings/PriceSummary";
import PolicyAcceptance from "@/components/bookings/PolicyAcceptance";
import StripePayment from "@/components/bookings/StripePayment";
import { FlightBooking, HoldResponse, Passenger, PassengerType } from "@/types/booking";

const emptyPassenger = (type: PassengerType): Passenger => ({
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  type,
  extraBaggage: 0,
});

function ageOn(dob: string) {
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

function validate(passengers: Passenger[]) {
  const errors: Record<number, string> = {};
  passengers.forEach((p, i) => {
    if (!p.firstName.trim() || !p.lastName.trim()) {
      errors[i] = "First and last name are required.";
    } else if (!p.dateOfBirth || isNaN(new Date(p.dateOfBirth).getTime())) {
      errors[i] = "A valid date of birth is required.";
    } else if (new Date(p.dateOfBirth) > new Date()) {
      errors[i] = "Date of birth cannot be in the future.";
    } else {
      const age = ageOn(p.dateOfBirth);
      if (p.type === "adult" && age < 12) errors[i] = "Adults must be 12 or older.";
      if (p.type === "child" && (age < 2 || age >= 12)) errors[i] = "Children must be 2-11 years old.";
      if (p.type === "infant" && age >= 2) errors[i] = "Infants must be under 2 years old.";
    }
  });
  return errors;
}

function errMsg(e: any): string {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || "Something went wrong. Please try again.";
}

function BookingCheckout() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();

  const adults = Number(sp.get("adults") ?? 1);
  const children = Number(sp.get("children") ?? 0);
  const infants = Number(sp.get("infants") ?? 0);
  const cabin = sp.get("cabin") ?? "economy";

  const [hold, setHold] = useState<HoldResponse | null>(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<FlightBooking | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payment, setPayment] = useState<{ paymentId: string; clientSecret: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});
  const [passengers, setPassengers] = useState<Passenger[]>([
    ...Array.from({ length: adults }, () => emptyPassenger("adult")),
    ...Array.from({ length: children }, () => emptyPassenger("child")),
    ...Array.from({ length: infants }, () => emptyPassenger("infant")),
  ]);

  const held = useRef(false);

  useEffect(() => {
    if (held.current) return;
    held.current = true;
    holdSeats({ flightId: id, cabinClass: cabin, adults, children, infants })
      .then(setHold)
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id, cabin, adults, children, infants]);

  const handleExpire = useCallback(() => setExpired(true), []);

  const handleSubmit = async () => {
    if (!hold) return;
    const errors = validate(passengers);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    setError("");
    try {
      const created = await createFlightBooking({
        flightId: id,
        holdId: hold.holdId,
        cabinClass: cabin,
        passengers,
      });
      setBooking(created);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async () => {
    if (!booking) return;
    setPaying(true);
    setError("");
    try {
      setPayment(await createPayment(booking._id));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <p className="p-6">Holding your seats...</p>;

  if (expired) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">Your seat hold has expired</h1>
        <p>The seats were released. Please search again.</p>
        <button
          className="rounded bg-blue-600 px-4 py-2 text-white"
          onClick={() => router.push("/flights")}
        >
          Search again
        </button>
      </div>
    );
  }

  if (!hold) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">Could not hold seats</h1>
        <p className="text-red-600">{error}</p>
        <button
          className="rounded bg-blue-600 px-4 py-2 text-white"
          onClick={() => router.push("/flights")}
        >
          Back to flights
        </button>
      </div>
    );
  }

  if (booking) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">Review and pay</h1>
        <HoldTimer expiresAt={hold.expiresAt} onExpire={handleExpire} />
        <PriceSummary booking={booking} />
        <PolicyAcceptance bookingId={booking._id} onAccepted={() => setAccepted(true)} />
        {error && <p className="text-red-600">{error}</p>}
        {!payment ? (
          <button
            className="rounded bg-green-600 px-6 py-2 text-white disabled:opacity-50"
            disabled={!accepted || paying}
            onClick={handlePay}
          >
            {paying ? "Preparing payment..." : "Continue to payment"}
          </button>
        ) : (
          <StripePayment clientSecret={payment.clientSecret} paymentId={payment.paymentId} />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Passenger details</h1>
      <HoldTimer expiresAt={hold.expiresAt} onExpire={handleExpire} />
      <PassengerForm passengers={passengers} onChange={setPassengers} errors={fieldErrors} />
      {error && <p className="text-red-600">{error}</p>}
      <button
        className="rounded bg-blue-600 px-6 py-2 text-white disabled:opacity-50"
        onClick={handleSubmit}
        disabled={submitting}
      >
        {submitting ? "Creating booking..." : "Continue"}
      </button>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <BookingCheckout />
    </Suspense>
  );
}