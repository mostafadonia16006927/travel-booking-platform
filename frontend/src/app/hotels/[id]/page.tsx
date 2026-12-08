import type { Metadata } from 'next';
import { Suspense } from 'react';
import HotelDetails from '../components/HotelDetails';

export const metadata: Metadata = {
  title: 'Hotel details',
  description: 'Hotel photos, rooms, prices, policies and guest reviews.',
};

export default function HotelDetailsPage() {
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>Loading&hellip;</p>}>
      <HotelDetails />
    </Suspense>
  );
}