"use client";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { api } from "@/api/axios";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string
);

function CheckoutForm({ paymentId }: { paymentId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
    if (!stripe || !elements) return;
    setLoading(true);
    setError("");
    
    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/payments/success?paymentId=${paymentId}`,
      },
      redirect: "if_required", // <-- Add this so we can simulate the webhook BEFORE redirecting
    });

    if (stripeError) {
      setError(stripeError.message ?? "Payment failed.");
      setLoading(false);
      return;
    }

    // SIMULATE THE WEBHOOK (because we are not using the Stripe CLI)
    try {
      await fetch(`http://localhost:3000/api/payments/simulate-webhook/${paymentId}`, {
        method: 'POST',
      });
    } catch (e) {
      console.log("Webhook simulation failed", e);
    }

    // Now redirect to the success page
    window.location.href = `/payments/success?paymentId=${paymentId}`;
  };

  return (
    <div className="space-y-4">
      <PaymentElement />
      {error && <p className="text-red-600">{error}</p>}
      <button
        className="rounded bg-green-600 px-6 py-2 text-white disabled:opacity-50"
        onClick={handleSubmit}
        disabled={!stripe || loading}
      >
        {loading ? "Processing..." : "Pay now"}
      </button>
    </div>
  );
}

export default function StripePayment({
  clientSecret,
  paymentId,
}: {
  clientSecret: string;
  paymentId: string;
}) {
  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm paymentId={paymentId} />
    </Elements>
  );
}