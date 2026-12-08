"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/api/axios";

type PublicTrip = {
  _id: string;
  title: string;
  countries?: string[];
  startDate?: string;
  days?: { _id: string; city?: string; activities?: { name: string }[] }[];
  user?: { name?: string };
  createdBy?: { name?: string };
};

export default function ExploreItinerariesPage() {
  const [trips, setTrips] = useState<PublicTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/itineraries/public")
      .then((response) => {
        const data = response.data?.data ?? response.data;
        setTrips(Array.isArray(data) ? data : data?.itineraries ?? []);
      })
      .catch(() => setError("Could not load public itineraries."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <Link href="/itineraries" className="text-sm text-blue-600">← My trips</Link>
        <h1 className="mt-3 text-3xl font-bold">Explore itineraries</h1>
        <p className="mt-2 text-gray-600">Discover public travel plans and get inspiration for your next trip.</p>
      </div>

      {loading && <p>Loading public trips...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && trips.length === 0 && (
        <div className="rounded-xl border p-8 text-center text-gray-600">
          No public itineraries are available yet.
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {trips.map((trip) => (
          <article key={trip._id} className="rounded-xl border bg-white p-5 shadow-sm">
            <div className="mb-3 text-3xl">🌍</div>
            <h2 className="text-xl font-semibold">{trip.title}</h2>
            <p className="mt-2 text-sm text-gray-600">
              {trip.countries?.join(", ") || "Countries not specified"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {trip.days?.length ?? 0} days
            </p>
            <Link
              href={`/itineraries/explore/${trip._id}`}
              className="mt-5 inline-block rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              View itinerary
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}