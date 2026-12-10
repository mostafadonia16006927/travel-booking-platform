import { Suspense } from "react";
import PaymentStatusPoller from "./PaymentStatusPoller";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading...</p>}>
      <PaymentStatusPoller />
    </Suspense>
  );
}