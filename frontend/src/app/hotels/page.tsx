import type { Metadata } from 'next';
import { Suspense } from 'react';
import HotelSearch from './components/HotelSearch';

export const metadata: Metadata = {
  title: 'Search hotels',
  description: 'Search hotels by city, dates and number of guests, then compare prices and ratings.',
};

export default function HotelsPage() {
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>Loading&hellip;</p>}>
      <HotelSearch />
    </Suspense>
  );
}