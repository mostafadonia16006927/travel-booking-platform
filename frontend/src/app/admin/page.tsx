'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else if (user.role !== 'admin') {
        router.push('/');
      }
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'admin') {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <p className="text-xl text-slate-500">Checking permissions...</p>
      </div>
    );
  }

  const cards = [
    { title: 'Manage Accounts', href: '/admin/users', desc: 'Create moderators, suspend users, and manage roles.', color: 'bg-purple-50 text-purple-700 border-purple-100' },
    { title: 'Manage Flights', href: '/admin/flights', desc: 'Create airlines, schedule flights, and manage inventory.', color: 'bg-blue-50 text-blue-700 border-blue-100' },
    { title: 'Manage Hotels', href: '/admin/hotels', desc: 'Add hotels, manage rooms, and update availability.', color: 'bg-teal-50 text-teal-700 border-teal-100' },
    { title: 'Moderation Reports', href: '/admin/reports', desc: 'Review reported content and moderate the platform.', color: 'bg-red-50 text-red-700 border-red-100' },
    { title: 'All Bookings', href: '/admin/bookings', desc: 'Inspect all flight and hotel reservations.', color: 'bg-green-50 text-green-700 border-green-100' },
    { title: 'Audit Logs', href: '/admin/audit-logs', desc: 'View a record of all administrative actions.', color: 'bg-slate-50 text-slate-700 border-slate-200' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-slate-500 mt-2">Welcome back, {user.name}. Manage the platform here.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => (
          <Link 
            key={card.title} 
            href={card.href} 
            className={`block p-6 rounded-2xl border ${card.color} hover:shadow-md transition-all hover:-translate-y-1`}
          >
            <h2 className="text-xl font-bold mb-2">{card.title}</h2>
            <p className="opacity-80 text-sm">{card.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}