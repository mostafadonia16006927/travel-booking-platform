'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function ModeratorDashboard() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    } else if (!isLoading && user?.role === 'traveler') {
      router.push('/');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return <p className="p-8 text-center text-gray-500">Loading...</p>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-4">Provider Dashboard</h1>
      <p className="text-gray-600 mb-8">
        Welcome, {user.name}. You are logged in as a {user.role.replace('_', ' ')}.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {user.role === 'airline_moderator' && (
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold text-blue-600 mb-2">Airline Management</h2>
            <p className="text-sm text-gray-600 mb-4">Manage your flights, cabins, and pricing.</p>
            <button
              onClick={() => router.push('/admin/flights')}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm"
            >
              Go to Flights
            </button>
          </div>
        )}

        {user.role === 'hotel_moderator' && (
          <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <h2 className="text-xl font-semibold text-green-600 mb-2">Hotel Management</h2>
            <p className="text-sm text-gray-600 mb-4">Manage your rooms, availability, and policies.</p>
            <button
              onClick={() => router.push('/admin/hotels')}
              className="bg-green-600 text-white px-4 py-2 rounded text-sm"
            >
              Go to Hotels
            </button>
          </div>
        )}
      </div>
    </div>
  );
}