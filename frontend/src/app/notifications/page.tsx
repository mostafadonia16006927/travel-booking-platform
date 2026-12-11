'use client';

import { useEffect, useState } from 'react';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

interface Notification {
  _id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user, isLoading } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      // Handle both array and paginated object
      const data = Array.isArray(res.data) ? res.data : (res.data.items || []);
      setNotifications(data);
    } catch {
      console.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (user) {
        await fetchNotifications();
      } else if (!isLoading) {
        setLoading(false);
      }
    };
    void init();
  }, [user, isLoading]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      await fetchNotifications();
    } catch {
      alert('Failed to mark all as read');
    }
  };

  if (isLoading || loading) return <div className="p-12 text-center text-slate-500">Loading notifications...</div>;
  if (!user) return <div className="p-12 text-center text-slate-500">Please log in to view notifications.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Notifications</h1>
        <button onClick={markAllRead} className="text-sm font-semibold text-teal-600 hover:underline">
          Mark all as read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          You have no notifications.
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((n) => (
            <div key={n._id} className={`bg-white rounded-xl border p-5 shadow-sm ${n.read ? 'border-slate-200 opacity-70' : 'border-teal-200 bg-teal-50'}`}>
              <h3 className="font-bold text-slate-900">{n.title}</h3>
              <p className="text-slate-700 mt-1">{n.body}</p>
              <p className="text-xs text-slate-400 mt-3">{new Date(n.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}