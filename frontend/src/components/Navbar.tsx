
'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/api/axios';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Notification {
  _id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();

  const [unread, setUnread] = useState(0);
  const [popup, setPopup] = useState<Notification | null>(null);

  const knownIds = useRef<Set<string>>(new Set());
  const initialized = useRef(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      const res = await api.get('/notifications');

      const data: Notification[] = Array.isArray(res.data)
        ? res.data
        : (res.data?.items ?? []);

      setUnread(
        typeof res.data?.unread === 'number'
          ? res.data.unread
          : data.filter((n) => !n.read).length
      );

      if (!initialized.current) {
        data.forEach((n) => knownIds.current.add(n._id));
        initialized.current = true;
        return;
      }

      const newNotifications = data.filter(
        (n) => !knownIds.current.has(n._id)
      );

      data.forEach((n) => knownIds.current.add(n._id));

      if (newNotifications.length > 0) {
        setPopup(newNotifications[0]);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const runFetch = () => {
      if (!cancelled) {
        void fetchNotifications();
      }
    };

    // Defer the initial fetch until after the effect has completed.
    Promise.resolve().then(runFetch);

    const intervalId = window.setInterval(runFetch, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!popup) return;

    const timeoutId = window.setTimeout(() => {
      setPopup(null);
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [popup]);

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
              <Link href="/my-bookings" className="text-sm font-medium text-slate-600 hover:text-teal-600">
                My Bookings
              </Link>
            )}
          </div>

          {/* Authentication */}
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

                <Link href="/profile" className="text-sm font-medium text-slate-600 hover:text-teal-600">
                  Profile
                </Link>

                {/* Notifications */}
                <Link href="/notifications" className="relative text-sm font-medium text-slate-600 hover:text-teal-600">
                  🔔 Notifications

                  {unread > 0 && (
                    <span className="absolute -top-2 -right-3 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-xs flex items-center justify-center">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </Link>

                <span className="text-sm font-medium text-slate-900 hidden sm:block">
                  Hi, {user.name}
                </span>

                <button onClick={logout} className="text-sm font-medium text-slate-500 hover:text-red-600">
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

      {/* Notification Popup */}
      {popup && (
        <div
          role="alert"
          className="fixed top-20 right-5 z-[100] w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-4"
        >
          <div className="flex justify-between items-start gap-3">
            <div>
              <p className="font-bold text-slate-900">{popup.title}</p>
              <p className="text-sm text-slate-600 mt-1">{popup.body}</p>
            </div>

            <button
              onClick={() => setPopup(null)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>

          <Link
            href="/notifications"
            onClick={() => setPopup(null)}
            className="block mt-3 text-sm font-semibold text-teal-600 hover:underline"
          >
            View notifications
          </Link>
        </div>
      )}
    </nav>
  );
}
