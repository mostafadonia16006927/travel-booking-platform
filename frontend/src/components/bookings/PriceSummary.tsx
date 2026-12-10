import { FlightBooking } from "@/types/booking";

export default function PriceSummary({ booking }: { booking: FlightBooking }) {
  const cur = booking.currency ?? "";
  const row = (label: string, value?: number) =>
    value !== undefined && (
      <div className="flex justify-between">
        <span>{label}</span>
        <span>{value.toFixed(2)} {cur}</span>
      </div>
    );

  return (
    <div className="space-y-2 rounded border p-4">
      <h2 className="text-lg font-semibold">Price summary</h2>
      {row("Base fare", booking.baseFare)}
      {row("Taxes", booking.taxes)}
      {row("Extra baggage", booking.baggageFees)}
      <hr />
      <div className="flex justify-between font-bold">
        <span>Total</span>
        <span>{booking.totalPrice?.toFixed(2)} {cur}</span>
      </div>
    </div>
  );
}