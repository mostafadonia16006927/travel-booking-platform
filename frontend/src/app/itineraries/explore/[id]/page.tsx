"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/api/axios";
import { useAuth } from "@/context/AuthContext";

type Activity = {
  _id: string;
  name: string;
  description?: string;
  time?: string;
  cost?: number;
  currency?: string;
};

type Day = {
  _id: string;
  city?: string;
  notes?: string;
  activities?: Activity[];
};

type Trip = {
  _id: string;
  title: string;
  countries?: string[];
  startDate?: string;
  days?: Day[];
};

function PublicItineraryDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user, isLoading } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cloning, setCloning] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/itineraries/public/${id}`)
      .then((response) => setTrip(response.data?.data ?? response.data))
      .catch(() => setError("Could not load this public itinerary."))
      .finally(() => setLoading(false));
  }, [id]);

  async function cloneTrip() {
    if (isLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }

    setCloning(true);
    setError("");
    try {
      const response = await api.post(`/itineraries/${id}/clone`);
      const data = response.data?.data ?? response.data;
      const newId = data?._id ?? data?.itinerary?._id;
      if (newId) {
        router.push(`/itineraries/${newId}`);
      } else {
        router.push("/itineraries");
      }
    } catch {
      setError("Could not clone this itinerary. Please try again.");
    } finally {
      setCloning(false);
    }
  }

  if (loading) return <main className="p-8">Loading itinerary...</main>;
  if (error && !trip) return <main className="p-8 text-red-600">{error}</main>;
  if (!trip) return <main className="p-8">Itinerary not found.</main>;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <Link href="/itineraries/explore" className="text-sm text-blue-600">← Explore itineraries</Link>

      <header className="rounded-xl border bg-white p-6">
        <p className="text-sm font-medium text-blue-600">PUBLIC ITINERARY</p>
        <h1 className="mt-2 text-3xl font-bold">{trip.title}</h1>
        <p className="mt-2 text-gray-600">{trip.countries?.join(", ")}</p>
        {trip.startDate && (
          <p className="mt-1 text-sm text-gray-500">
            Start date: {new Date(trip.startDate).toLocaleDateString()}
          </p>
        )}
        <button
          onClick={cloneTrip}
          disabled={cloning || isLoading}
          className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white disabled:opacity-50"
        >
          {cloning ? "Cloning..." : "Clone this itinerary"}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Trip plan</h2>
        {trip.days?.map((day, index) => (
          <article key={day._id} className="rounded-xl border p-5">
            <h3 className="text-lg font-semibold">
              Day {index + 1}{day.city ? ` — ${day.city}` : ""}
            </h3>
            {day.notes && <p className="mt-2 text-gray-600">{day.notes}</p>}
            <div className="mt-4 space-y-3">
              {day.activities?.map((activity) => (
                <div key={activity._id} className="rounded-lg bg-gray-50 p-3">
                  <p className="font-medium">{activity.name}</p>
                  {activity.description && <p className="text-sm text-gray-600">{activity.description}</p>}
                  {activity.time && <p className="text-sm text-gray-500">{activity.time}</p>}
                  {activity.cost !== undefined && (
                    <p className="text-sm text-gray-500">{activity.cost} {activity.currency}</p>
                  )}
                </div>
              ))}
              {!day.activities?.length && <p className="text-sm text-gray-500">No activities listed.</p>}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default function PublicItineraryDetailPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading public itinerary...</main>}>
      <PublicItineraryDetailContent />
    </Suspense>
  );
}