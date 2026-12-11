'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold text-xl">
                T
              </div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">
                Travel<span className="text-teal-600">Platform</span>
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/flights" className="text-sm font-medium text-slate-600 hover:text-teal-600">Flights</Link>
            <Link href="/hotels" className="text-sm font-medium text-slate-600 hover:text-teal-600">Hotels</Link>
            <Link href="/itineraries" className="text-sm font-medium text-slate-600 hover:text-teal-600">Itineraries</Link>
            <Link href="/blog" className="text-sm font-medium text-slate-600 hover:text-teal-600">Blog</Link>
            {user && (
              <Link href="/my-bookings" className="text-sm font-medium text-slate-600 hover:text-teal-600">My Bookings</Link>
            )}
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            {isLoading ? (
              <span className="text-sm text-slate-400">Loading...</span>
            ) : user ? (
              <>
                {user.role === 'admin' && (
                  <Link href="/admin" className="text-xs font-bold uppercase tracking-wider text-red-600 bg-red-50 px-3 py-1.5 rounded-full hover:bg-red-100">
                    Admin
                  </Link>
                )}
                {(user.role === 'airline_moderator' || user.role === 'hotel_moderator') && (
                  <Link href="/moderator" className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100">
                    Provider
                  </Link>
                )}
                
                {/* NEW PROFILE LINK */}
                <Link href="/profile" className="text-sm font-medium text-slate-600 hover:text-teal-600">
                  Profile
                </Link>
                                <Link href="/notifications" className="text-sm font-medium text-slate-600 hover:text-teal-600">
                  🔔 Notifications
                </Link>

                <span className="text-sm font-medium text-slate-900 hidden sm:block">
                  Hi, {user.name}
                </span>
                <button
                  onClick={logout}
                  className="text-sm font-medium text-slate-500 hover:text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-slate-900 hover:text-teal-600">
                  Login
                </Link>
                <Link href="/register" className="text-sm font-medium bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 shadow-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}