import { Suspense } from 'react';
import FlightDetails from './FlightDetails';

export default async function FlightDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading flight details...</div>}>
      <FlightDetails flightId={id} />
    </Suspense>
  );
}