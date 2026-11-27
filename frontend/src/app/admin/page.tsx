'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  // Protect the route: If not admin, kick them out
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else if (user.role !== 'admin') {
        router.push('/'); // Normal users go to home
      }
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'admin') {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <p className="text-xl text-gray-500">Checking permissions...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* M2's Flight Admin */}
        <Link href="/admin/flights" className="block p-6 bg-white rounded-lg shadow hover:shadow-lg transition">
          <h2 className="text-xl font-semibold text-blue-600 mb-2">Manage Flights</h2>
          <p className="text-gray-600">Create airlines, schedule flights, and manage inventory.</p>
        </Link>

        {/* M4's Hotel Admin */}
        <Link href="/admin/hotels" className="block p-6 bg-white rounded-lg shadow hover:shadow-lg transition">
          <h2 className="text-xl font-semibold text-blue-600 mb-2">Manage Hotels</h2>
          <p className="text-gray-600">Add hotels, manage rooms, and update availability.</p>
        </Link>

        {/* M7's Reports Admin */}
        <Link href="/admin/reports" className="block p-6 bg-white rounded-lg shadow hover:shadow-lg transition">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Moderation Reports</h2>
          <p className="text-gray-600">Review reported content and moderate the platform.</p>
        </Link>

      </div>
    </div>
  );
}