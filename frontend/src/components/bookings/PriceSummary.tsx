import { FlightBooking } from "@/types/booking";

export default function PriceSummary({ booking }: { booking: FlightBooking }) {
  const cur = booking.currency ?? "";
  const total = booking.totalPrice ?? 0;
  const baggage = booking.baggageFee ?? 0;
  const taxes = booking.taxes ?? 0;

  // Use baseFare if the backend sends it, otherwise work it out from the total
  const fare = booking.baseFare ?? Math.max(0, total - baggage - taxes);

  const row = (label: string, value: number) => (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>
        {value.toFixed(2)} {cur}
      </span>
    </div>
  );

  return (
    <div className="space-y-2 rounded border p-4">
      <h2 className="text-lg font-semibold">Price summary</h2>
      {booking.totalPrice !== undefined && row("Flight fare", fare)}
      {booking.taxes !== undefined && row("Taxes", taxes)}
      {baggage > 0 && row("Extra baggage", baggage)}
      <hr />
      <div className="flex justify-between font-bold">
        <span>Total</span>
        <span>
          {total.toFixed(2)} {cur}
        </span>
      </div>
    </div>
  );
}