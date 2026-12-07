import FlightDetails from './FlightDetails';

export default async function FlightDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FlightDetails flightId={id} />;
}
