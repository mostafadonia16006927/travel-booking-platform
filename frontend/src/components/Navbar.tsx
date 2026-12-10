'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo / Home Link */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="text-2xl font-bold text-blue-600">
              TravelPlatform
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex space-x-8">
            <Link href="/flights" className="text-gray-700 hover:text-blue-600">Flights</Link>
            <Link href="/hotels" className="text-gray-700 hover:text-blue-600">Hotels</Link>
            <Link href="/itineraries" className="text-gray-700 hover:text-blue-600">Itineraries</Link>
            <Link href="/blog" className="text-gray-700 hover:text-blue-600">Blog</Link>
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            {isLoading ? (
              <span className="text-gray-400">Loading...</span>
            ) : user ? (
              <>
                {user.role === 'admin' && (
                  <Link href="/admin" className="text-sm font-medium text-red-600 hover:text-red-700">
                    Admin Dashboard
                  </Link>
                )}
                {(user.role === 'airline_moderator' || user.role === 'hotel_moderator') && (
                  <Link href="/moderator" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                    Provider Dashboard
                  </Link>
                )}
                <span className="text-sm text-gray-700">Hi, {user.name}</span>
                <button
                  onClick={logout}
                  className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-gray-700 hover:text-blue-600 font-medium">
                  Login
                </Link>
                <Link href="/register" className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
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