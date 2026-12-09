import type { Metadata } from 'next';
import AdminHotels from './AdminHotels';

export const metadata: Metadata = {
  title: 'Admin: hotels',
  robots: { index: false, follow: false }, // private dashboard: keep it out of search engines
};

export default function AdminHotelsPage() {
  return <AdminHotels />;
}