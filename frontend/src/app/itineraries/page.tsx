'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

interface Itinerary {
  _id: string;
  title: string;
  countries: string[];
  startDate: string;
  visibility: 'private' | 'public';
  days: unknown[];
}

export default function ItinerariesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const [trips, setTrips] = useState<Itinerary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [countries, setCountries] = useState('');
  const [startDate, setStartDate] = useState('');
  const [creating, setCreating] = useState(false);

  async function loadTrips() {
    try {
      setError('');
      const response = await api.get('/itineraries');
      setTrips(Array.isArray(response.data) ? response.data : response.data.data ?? []);
    } catch {
      setError('Could not load your trips. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace('/login');
      } else {
        loadTrips();
      }
    }
  }, [user, isLoading, router]);

  async function createTrip(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const countryList = countries.split(',').map((item) => item.trim()).filter(Boolean);

    if (!countryList.length) {
      setError('Please enter at least one country.');
      return;
    }

    try {
      setCreating(true);
      setError('');

      await api.post('/itineraries', {
        title: title.trim(),
        countries: countryList,
        startDate,
      });

      setTitle('');
      setCountries('');
      setStartDate('');
      await loadTrips();
    } catch {
      setError('Could not create your trip. Check your details and try again.');
    } finally {
      setCreating(false);
    }
  }

  async function deleteTrip(id: string) {
    if (!window.confirm('Are you sure you want to delete this trip?')) return;

    try {
      await api.delete(`/itineraries/${id}`);
      setTrips((previous) => previous.filter((trip) => trip._id !== id));
    } catch {
      setError('Could not delete this trip.');
    }
  }

  if (isLoading || loading) {
    return <div className="p-12 text-center text-gray-500">Loading your trips...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">Trip Planner</p>
        <h1 className="text-3xl font-bold text-gray-900">My Trips</h1>
        <p className="mt-2 text-gray-600">Create, organize, and manage your travel itineraries.</p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      <section className="mb-10 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold text-gray-900">Create a new trip</h2>

        <form onSubmit={createTrip} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <input
            required
            maxLength={100}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Trip title"
            className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
          />

          <input
            required
            value={countries}
            onChange={(event) => setCountries(event.target.value)}
            placeholder="Countries (e.g. Egypt, Italy)"
            className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
          />

          <input
            required
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
          />

          <button
            disabled={creating}
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 md:col-span-3"
          >
            {creating ? 'Creating...' : '+ Create Trip'}
          </button>
        </form>
      </section>

      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Your itineraries</h2>
        <span className="text-sm text-gray-500">{trips.length} trips</span>
      </div>

      {trips.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-800">No trips yet</h3>
          <p className="mt-2 text-gray-500">Create your first trip using the form above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <article key={trip._id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-start justify-between">
                <h3 className="text-lg font-bold text-gray-900">{trip.title}</h3>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                  {trip.visibility}
                </span>
              </div>

              <p className="mb-2 text-sm text-gray-600">
                {trip.countries?.join(', ')}
              </p>

              <p className="mb-5 text-sm text-gray-500">
                Start: {new Date(trip.startDate).toLocaleDateString()}
              </p>

              <p className="mb-5 text-sm text-gray-500">
                {trip.days?.length ?? 0} itinerary days
              </p>

              <div className="flex gap-3">
                <Link
                  href={`/itineraries/${trip._id}`}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Open trip
                </Link>

                <button
                  onClick={() => deleteTrip(trip._id)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
