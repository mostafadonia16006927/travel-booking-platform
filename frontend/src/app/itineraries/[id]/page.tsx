'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

type BudgetSummary = {
  itineraryId: string;
  preferredCurrency: string;
  rateDate: string | null;
  totalsByCurrency: Record<string, Record<string, number>>;
  convertedTotals: Record<string, number>;
  days: {
    dayId: string;
    dayNumber: number;
    date?: string;
    totalsByCurrency: Record<string, Record<string, number>>;
    convertedTotals: Record<string, number>;
  }[];
  note: string;
};
type Activity = {
  _id: string;
  name: string;
  description?: string;
  cost?: number;
  currency?: string;
  images?: { _id: string; url: string; filename?: string }[];
};

type Budget = { _id: string; name: string; category: string; amount: number; currency: string };
type Transport = { _id: string; mode: string; fromCity: string; toCity: string; amount: number; currency: string };
type Day = {
  _id: string;
  city?: string;
  notes?: string;
  activities?: Activity[];
  budgets?: Budget[];
  transports?: Transport[];
};

type Trip = {
  _id: string;
  title: string;
  countries?: string[];
  startDate?: string;
  visibility?: string;
  days?: Day[];
};

function ItineraryEditorContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [city, setCity] = useState('');
  const [activityNames, setActivityNames] = useState<Record<string, string>>({});
  const [activityCosts, setActivityCosts] = useState<Record<string, string>>({});
  const [flightOrigin, setFlightOrigin] = useState("CAI");
  const [flightTripType, setFlightTripType] = useState<"one_way" | "round_trip">("one_way");
  const [flightDeparture, setFlightDeparture] = useState("");
  const [flightReturn, setFlightReturn] = useState("");
  const [flightAdults, setFlightAdults] = useState("1");
  const [flightChildren, setFlightChildren] = useState("0");
  const [flightInfants, setFlightInfants] = useState("0");
  const [flightCabin, setFlightCabin] = useState("economy");
  const [flightResults, setFlightResults] = useState<any>(null);
  const [flightLoading, setFlightLoading] = useState(false);
  const [hotelResults, setHotelResults] = useState<Record<string, any[]>>({});
  const [hotelLoading, setHotelLoading] = useState<Record<string, boolean>>({});
  const [hotelGuests, setHotelGuests] = useState<Record<string, string>>({});
  const [hotelRooms, setHotelRooms] = useState<Record<string, string>>({});
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);

  async function loadTrip() {
    try {
      const response = await api.get(`/itineraries/${id}`);
      setTrip(response.data?.data ?? response.data);
      void loadBudgetSummary();
      setError('');
    } catch {
      setError('Could not load this trip. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function loadBudgetSummary() {
    try {
      const response = await api.get(`/itineraries/${id}/budget-summary`);
      setBudgetSummary(response.data?.data ?? response.data);
    } catch {
      setBudgetSummary(null);
    }
  }
  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (user && id) loadTrip();
  }, [user, isLoading, id]);

  async function addDay() {
    if (!city.trim()) return;
    try {
      await api.post(`/itineraries/${id}/days`, { city });
      setCity('');
      await loadTrip();
    } catch {
      setError('Could not add the day.');
    }
  }

  async function moveDay(index: number, direction: number) {
    if (!trip?.days) return;
    const days = [...trip.days];
    const target = index + direction;
    if (target < 0 || target >= days.length) return;

    [days[index], days[target]] = [days[target], days[index]];

    try {
      await api.patch(`/itineraries/${id}/days/reorder`, {
        dayIds: days.map((day) => day._id),
      });
      await loadTrip();
    } catch {
      setError('Could not reorder the days.');
    }
  }

  async function deleteDay(dayId: string) {
    if (!confirm('Delete this day and its activities?')) return;
    try {
      await api.delete(`/itineraries/${id}/days/${dayId}`);
      await loadTrip();
    } catch {
      setError('Could not delete the day.');
    }
  }

  async function addBudget(dayId: string) {
    const name = window.prompt('Budget name:');
    if (!name?.trim()) return;
    const categories = ['food', 'accommodation', 'in_city_transport', 'activities'];
    const category = window.prompt(
      'Category: food, accommodation, in_city_transport, activities',
      'food'
    );
    if (!category || !categories.includes(category)) {
      setError('Choose a valid budget category.');
      return;
    }
    const amountText = window.prompt('Amount:');
    const amount = Number(amountText);
    if (!amountText || !Number.isFinite(amount) || amount < 0) return;
    const currency = window.prompt('Currency code (e.g. USD, EGP):', 'USD');
    if (!currency?.trim() || currency.trim().length !== 3) return;

    try {
      await api.post(`/itineraries/${id}/days/${dayId}/budgets`, {
        name: name.trim(),
        category,
        amount,
        currency: currency.trim().toUpperCase(),
      });
      setError('');
      await loadTrip();
    } catch {
      setError('Could not add the budget entry.');
    }
  }

  async function deleteBudget(dayId: string, budgetId: string) {
    try {
      await api.delete(`/itineraries/${id}/days/${dayId}/budgets/${budgetId}`);
      await loadTrip();
    } catch {
      setError('Could not delete the budget entry.');
    }
  }

  async function addTransport(dayId: string) {
    const modes = ['flight', 'train', 'bus', 'car', 'ferry', 'other'];
    const mode = window.prompt(
      'Transport mode: flight, train, bus, car, ferry, other',
      'train'
    );
    if (!mode || !modes.includes(mode)) {
      setError('Choose a valid transport mode.');
      return;
    }
    const fromCity = window.prompt('From city:');
    if (!fromCity?.trim()) return;
    const toCity = window.prompt('To city:');
    if (!toCity?.trim()) return;
    const amountText = window.prompt('Transport cost:');
    const amount = Number(amountText);
    if (!amountText || !Number.isFinite(amount) || amount < 0) return;
    const currency = window.prompt('Currency code (e.g. USD, EGP):', 'USD');
    if (!currency?.trim() || currency.trim().length !== 3) return;

    try {
      await api.post(`/itineraries/${id}/days/${dayId}/transports`, {
        mode,
        fromCity: fromCity.trim(),
        toCity: toCity.trim(),
        amount,
        currency: currency.trim().toUpperCase(),
      });
      setError('');
      await loadTrip();
    } catch {
      setError('Could not add the transport entry.');
    }
  }

  async function deleteTransport(dayId: string, transportId: string) {
    try {
      await api.delete(
        `/itineraries/${id}/days/${dayId}/transports/${transportId}`
      );
      await loadTrip();
    } catch {
      setError('Could not delete the transport entry.');
    }
  }

  async function searchHotels(day: Day) {
    if (!day.city?.trim()) {
      setError('Add a city to this day before searching for hotels.');
      return;
    }

    const guests = Number(hotelGuests[day._id] || 1);
    const rooms = Number(hotelRooms[day._id] || 1);

    if (!Number.isInteger(guests) || guests < 1 || !Number.isInteger(rooms) || rooms < 1) {
      setError('Guests and rooms must both be at least 1.');
      return;
    }

    setHotelLoading((current) => ({ ...current, [day._id]: true }));
    setError('');

    try {
      const response = await api.get(
        `/itineraries/${id}/days/${day._id}/hotels`,
        { params: { guests, rooms } }
      );

      const result = response.data?.data ?? response.data;
      setHotelResults((current) => ({
        ...current,
        [day._id]: Array.isArray(result?.hotels) ? result.hotels : [],
      }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not search for hotels. Check the day city and try again.');
      setHotelResults((current) => ({ ...current, [day._id]: [] }));
    } finally {
      setHotelLoading((current) => ({ ...current, [day._id]: false }));
    }
  }
  async function searchFlights() {
    if (!flightOrigin.trim()) {
      setError("Enter your departure airport code.");
      return;
    }

    const adults = Number(flightAdults);
    const children = Number(flightChildren);
    const infants = Number(flightInfants);

    if (!Number.isInteger(adults) || adults < 1 ||
        !Number.isInteger(children) || children < 0 ||
        !Number.isInteger(infants) || infants < 0) {
      setError("Enter valid passenger numbers. At least one adult is required.");
      return;
    }

    if (flightTripType === "round_trip" && flightReturn && flightDeparture && flightReturn < flightDeparture) {
      setError("Return date cannot be before departure date.");
      return;
    }

    setFlightLoading(true);
    setError("");

    try {
      const response = await api.post(`/itineraries/${id}/flights/search`, {
        origin: flightOrigin.trim().toUpperCase(),
        tripType: flightTripType,
        ...(flightDeparture ? { departureDate: flightDeparture } : {}),
        ...(flightTripType === "round_trip" && flightReturn ? { returnDate: flightReturn } : {}),
        adults,
        children,
        infants,
        cabinClass: flightCabin,
      });

      setFlightResults(response.data?.data ?? response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not search flights. Please try again.");
      setFlightResults(null);
    } finally {
      setFlightLoading(false);
    }
  }
  async function addActivity(dayId: string) {
    const name = activityNames[dayId]?.trim();
    if (!name) return;

    const cost = activityCosts[dayId];
    try {
      await api.post(`/itineraries/${id}/days/${dayId}/activities`, {
        name,
        ...(cost ? { cost: Number(cost), currency: 'USD' } : {}),
      });
      setActivityNames({ ...activityNames, [dayId]: '' });
      setActivityCosts({ ...activityCosts, [dayId]: '' });
      await loadTrip();
    } catch {
      setError('Could not add the activity.');
    }
  }

  async function editActivity(dayId: string, activity: Activity) {
    const name = window.prompt('Activity name:', activity.name);
    if (name === null || !name.trim()) return;

    const costText = window.prompt(
      'Activity cost (leave blank if none):',
      activity.cost?.toString() || ''
    );
    if (costText === null) return;

    try {
      await api.patch(
        `/itineraries/${id}/days/${dayId}/activities/${activity._id}`,
        {
          name: name.trim(),
          ...(costText.trim() ? { cost: Number(costText) } : {}),
        }
      );
      await loadTrip();
    } catch {
      setError('Could not update the activity.');
    }
  }

  async function deleteActivityImage(
    dayId: string,
    activityId: string,
    imageId: string
  ) {
    if (!window.confirm('Remove this activity photo?')) return;

    try {
      await api.delete(
        `/itineraries/${id}/days/${dayId}/activities/${activityId}/images/${imageId}`
      );
      setError('');
      await loadTrip();
    } catch (error: any) {
      setError(
        error.response?.data?.message || 'Failed to remove activity photo.'
      );
    }
  }
  async function uploadActivityImage(
    dayId: string,
    activityId: string,
    file?: File
  ) {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPG and PNG images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post(
        `/itineraries/${id}/days/${dayId}/activities/${activityId}/images`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setError('');
      await loadTrip();
    } catch {
      setError('Could not upload the image.');
    }
  }

  async function deleteActivity(dayId: string, activityId: string) {
    try {
      await api.delete(
        `/itineraries/${id}/days/${dayId}/activities/${activityId}`
      );
      await loadTrip();
    } catch {
      setError('Could not delete the activity.');
    }
  }

  async function toggleVisibility() {
    if (!trip) return;
    const visibility = trip.visibility === 'public' ? 'private' : 'public';
    try {
      await api.patch(`/itineraries/${id}/visibility`, { visibility });
      await loadTrip();
    } catch {
      setError('Could not update trip visibility.');
    }
  }

  if (loading || isLoading) {
    return <main className="p-8">Loading your trip...</main>;
  }

  if (!trip) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p>{error || 'Trip not found.'}</p>
        <Link href="/itineraries">Back to My Trips</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      {budgetSummary && (
        <section className="rounded-2xl border border-blue-200 bg-blue-50 p-6 text-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Trip Budget Summary</h2>
              <p className="mt-1 text-sm text-slate-600">
                All budgets, activity costs and intercity transport combined
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold">
              {budgetSummary.preferredCurrency}
            </span>
          </div>

          <div className="mt-5 rounded-xl bg-white p-5">
            <p className="text-sm text-slate-500">Total trip expenses</p>
            <p className="mt-1 text-3xl font-bold">
              {Object.values(budgetSummary.convertedTotals)
                .reduce((total, amount) => total + amount, 0)
                .toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              {' '}{budgetSummary.preferredCurrency}
            </p>
            {budgetSummary.rateDate && (
              <p className="mt-2 text-xs text-slate-500">
                Exchange rates dated {budgetSummary.rateDate}
              </p>
            )}
          </div>

          <h3 className="mt-5 font-semibold">Expenses by category</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(budgetSummary.convertedTotals).map(([category, amount]) => (
              <div key={category} className="rounded-xl bg-white p-4">
                <p className="text-sm capitalize text-slate-500">
                  {category.replaceAll('_', ' ')}
                </p>
                <p className="mt-1 text-lg font-bold">
                  {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {' '}{budgetSummary.preferredCurrency}
                </p>
              </div>
            ))}
            {Object.keys(budgetSummary.convertedTotals).length === 0 && (
              <p className="text-sm text-slate-500">No expenses have been added yet.</p>
            )}
          </div>

          <h3 className="mt-5 font-semibold">Daily expense totals</h3>
          <div className="mt-3 space-y-2">
            {budgetSummary.days.map((day) => {
              const total = Object.values(day.convertedTotals)
                .reduce((sum, amount) => sum + amount, 0);
              return (
                <div key={day.dayId} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3">
                  <span className="font-medium">Day {day.dayNumber}</span>
                  <span className="font-semibold">
                    {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    {' '}{budgetSummary.preferredCurrency}
                  </span>
                </div>
              );
            })}
            {budgetSummary.days.length === 0 && (
              <p className="text-sm text-slate-500">Add itinerary days to see daily totals.</p>
            )}
          </div>
        </section>
      )}
      <Link href="/itineraries" className="text-blue-600 hover:underline">
        ← Back to My Trips
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{trip.title}</h1>
          <p className="mt-2 text-gray-600">
            {trip.countries?.join(', ')}
            {trip.startDate
              ? ` · ${new Date(trip.startDate).toLocaleDateString()}`
              : ''}
          </p>
        </div>
        <button
          onClick={toggleVisibility}
          className="rounded-lg border px-4 py-2"
        >
          Make {trip.visibility === 'public' ? 'Private' : 'Public'}
        </button>
      </header>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>
      )}

      <section className="rounded-xl border p-5">
        <h2 className="mb-3 text-xl font-semibold">Add a day</h2>
        <div className="flex flex-wrap gap-3">
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City or destination"
            className="min-w-0 flex-1 rounded-lg border p-3"
          />
          <button
            onClick={addDay}
            className="rounded-lg bg-blue-600 px-5 py-3 text-white"
          >
            Add day
          </button>
        </div>
      </section>

      <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold">Find Flights</h2>
        <p className="mb-4 mt-1 text-sm text-gray-500">
          Search from your departure airport to airports matching your itinerary's first city.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium">Origin airport code
            <input value={flightOrigin} onChange={(e) => setFlightOrigin(e.target.value.toUpperCase())}
              placeholder="CAI" maxLength={3}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>

          <label className="text-sm font-medium">Trip type
            <select value={flightTripType} onChange={(e) => setFlightTripType(e.target.value as "one_way" | "round_trip")}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
              <option value="one_way">One way</option>
              <option value="round_trip">Round trip</option>
            </select>
          </label>

          <label className="text-sm font-medium">Departure date
            <input type="date" value={flightDeparture} onChange={(e) => setFlightDeparture(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>

          {flightTripType === "round_trip" && (
            <label className="text-sm font-medium">Return date
              <input type="date" value={flightReturn} onChange={(e) => setFlightReturn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
          )}

          <label className="text-sm font-medium">Adults
            <input type="number" min="1" value={flightAdults} onChange={(e) => setFlightAdults(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>

          <label className="text-sm font-medium">Children
            <input type="number" min="0" value={flightChildren} onChange={(e) => setFlightChildren(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>

          <label className="text-sm font-medium">Infants
            <input type="number" min="0" value={flightInfants} onChange={(e) => setFlightInfants(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>

          <label className="text-sm font-medium">Cabin class
            <select value={flightCabin} onChange={(e) => setFlightCabin(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
              <option value="economy">Economy</option>
              <option value="premium_economy">Premium economy</option>
              <option value="business">Business</option>
              <option value="first">First class</option>
            </select>
          </label>
        </div>

        <button type="button" onClick={searchFlights} disabled={flightLoading}
          className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {flightLoading ? "Searching flights..." : "Search flights"}
        </button>

        {flightResults && (
          <div className="mt-6 space-y-4">
            <h3 className="font-semibold">Flight search results — {flightResults.city}</h3>
            {Array.isArray(flightResults.destinations) && flightResults.destinations.length > 0 ? (
              flightResults.destinations.map((destination: any, index: number) => {
                const airport = destination.airport || {};
                const search = destination.search || destination;
                const offers = search.flights || search.results || search.offers || search.data || [];

                return (
                  <div key={airport.code || index} className="rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold">
                      {airport.name || airport.city || "Destination"}
                      {airport.code ? ` (${airport.code})` : ""}
                    </h4>
                    {airport.country && <p className="text-sm text-gray-500">{airport.country}</p>}
                    {Array.isArray(offers) && offers.length > 0 ? offers.map((offer: any, i: number) => {
                      const price = offer.price?.total ?? offer.price ?? offer.total ?? offer.amount;
                      const currency = offer.price?.currency || offer.currency || "";
                      const link = offer.deepLink || offer.bookingUrl || offer.url;
                      return (
                        <div key={offer.id || i} className="mt-3 flex flex-wrap justify-between gap-3 rounded-lg bg-gray-50 p-3">
                          <div>
                            <p className="font-medium">{price !== undefined ? `${price} ${currency}` : `Flight option ${i + 1}`}</p>
                            <p className="text-xs text-gray-500">{offer.airline || offer.carrier || offer.duration || ""}</p>
                          </div>
                          {link && <a href={link} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline">View flight</a>}
                        </div>
                      );
                    }) : <p className="mt-2 text-sm text-gray-500">No flight offers returned for this destination.</p>}
                  </div>
                );
              })
            ) : <p className="text-sm text-gray-500">No destination airports or flight results found.</p>}
          </div>
        )}
      </section>
      <section className="space-y-5">
        <h2 className="text-2xl font-bold">Your itinerary</h2>

        {trip.days?.length ? (
          trip.days.map((day, index) => (
            <article key={day._id} className="space-y-4 rounded-xl border p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">
                    Day {index + 1}{day.city ? ` — ${day.city}` : ''}
                  </h3>
                  {day.notes && <p className="text-gray-600">{day.notes}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => moveDay(index, -1)}
                    disabled={index === 0}
                    className="rounded border px-3 py-1 disabled:opacity-30"
                  >
                    ↑ Up
                  </button>
                  <button
                    onClick={() => moveDay(index, 1)}
                    disabled={index === (trip.days?.length ?? 0) - 1}
                    className="rounded border px-3 py-1 disabled:opacity-30"
                  >
                    ↓ Down
                  </button>
                  <button
                    onClick={() => deleteDay(day._id)}
                    className="text-sm text-red-600"
                  >
                    Delete day
                  </button>
                </div>
              </div>

              <section className="space-y-3 rounded-lg bg-blue-50 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Daily budget</h4>
                  <button onClick={() => addBudget(day._id)} className="text-sm font-medium text-blue-700">
                    + Add budget
                  </button>
                </div>
                {day.budgets?.map((budget) => (
                  <div key={budget._id} className="flex justify-between gap-3 text-sm">
                    <span>{budget.name} · {budget.category}</span>
                    <span>
                      {budget.amount} {budget.currency}
                      <button onClick={() => deleteBudget(day._id, budget._id)} className="ml-3 text-red-600">
                        Delete
                      </button>
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-2 font-semibold">
                  <span>Budget total (same currency entries)</span>
                  <span>
                    {(day.budgets || []).reduce((sum, item) => sum + item.amount, 0).toFixed(2)}
                  </span>
                </div>
              </section>

              <section className="space-y-3 rounded-lg bg-gray-50 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Transport costs</h4>
                  <button onClick={() => addTransport(day._id)} className="text-sm font-medium text-blue-700">
                    + Add transport
                  </button>
                </div>
                {day.transports?.map((transport) => (
                  <div key={transport._id} className="flex flex-wrap justify-between gap-2 text-sm">
                    <span>
                      {transport.mode}: {transport.fromCity} → {transport.toCity}
                    </span>
                    <span>
                      {transport.amount} {transport.currency}
                      <button onClick={() => deleteTransport(day._id, transport._id)} className="ml-3 text-red-600">
                        Delete
                      </button>
                    </span>
                  </div>
                ))}
              </section>

              <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <h4 className="font-semibold">Find hotels in {day.city || 'this city'}</h4>
                  <p className="text-sm text-slate-500">
                    Hotel dates are calculated from consecutive itinerary days in the same city.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <label className="text-sm">
                    Guests
                    <input
                      type="number"
                      min="1"
                      value={hotelGuests[day._id] ?? '1'}
                      onChange={(event) => setHotelGuests((current) => ({ ...current, [day._id]: event.target.value }))}
                      className="mt-1 block w-24 rounded-lg border px-3 py-2"
                    />
                  </label>
                  <label className="text-sm">
                    Rooms
                    <input
                      type="number"
                      min="1"
                      value={hotelRooms[day._id] ?? '1'}
                      onChange={(event) => setHotelRooms((current) => ({ ...current, [day._id]: event.target.value }))}
                      className="mt-1 block w-24 rounded-lg border px-3 py-2"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => searchHotels(day)}
                    disabled={!day.city?.trim() || !!hotelLoading[day._id]}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {hotelLoading[day._id] ? 'Searching...' : 'Search hotels'}
                  </button>
                </div>

                {hotelResults[day._id] && (
                  <div className="space-y-3">
                    {hotelResults[day._id].length === 0 ? (
                      <p className="text-sm text-slate-500">No hotel results returned for this stay.</p>
                    ) : (
                      hotelResults[day._id].map((hotel: any, hotelIndex: number) => {
                        const hotelName = hotel.name || hotel.hotelName || hotel.title || 'Hotel option';
                        const hotelPrice = hotel.price?.total ?? hotel.price ?? hotel.rate?.price;
                        const hotelCurrency = hotel.currency || hotel.price?.currency || hotel.rate?.currency || '';
                        const hotelUrl = hotel.url || hotel.bookingUrl || hotel.link;

                        return (
                          <div key={hotel.id || hotel.hotelId || hotelIndex} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
                            <div>
                              <p className="font-medium">{hotelName}</p>
                              {(hotel.address || hotel.location) && (
                                <p className="text-sm text-slate-500">{hotel.address || hotel.location}</p>
                              )}
                              {hotelPrice != null && (
                                <p className="mt-1 text-sm font-semibold">
                                  {typeof hotelPrice === 'object' ? JSON.stringify(hotelPrice) : hotelPrice} {hotelCurrency}
                                </p>
                              )}
                            </div>
                            {hotelUrl && (
                              <a href={hotelUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-600 hover:underline">
                                View hotel
                              </a>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
              <div className="space-y-2">
                {day.activities?.map((activity) => (
                  <div
                    key={activity._id}
                    className="flex items-center justify-between rounded-lg bg-gray-50 p-3"
                  >
                    <div>
                      <p className="font-medium">{activity.name}</p>
                      {activity.description && (
                        <p className="text-sm text-gray-600">
                          {activity.description}
                        </p>
                      )}
                      {activity.cost != null && (
                        <p className="text-sm text-gray-600">
                          {activity.cost} {activity.currency || 'USD'}
                        </p>
                      )}
                    </div>
                      {activity.images?.length ? (
                        <div className="mt-3 flex flex-wrap gap-3">
                          {activity.images.map((image) => (
                            <div
                              key={image._id}
                              className="rounded-lg border bg-white p-2"
                            >
                              <img
                                src={image.url}
                                alt={`${activity.name} photo`}
                                className="h-24 w-32 rounded-md object-cover"
                              />
                              <button
                                onClick={() =>
                                  deleteActivityImage(
                                    day._id,
                                    activity._id,
                                    image._id
                                  )
                                }
                                className="mt-2 text-xs text-red-600 hover:underline"
                              >
                                Remove photo
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : null}                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => editActivity(day._id, activity)}
                        className="text-sm text-blue-600"
                      >
                        Edit
                      </button>
                      <label className="cursor-pointer text-sm text-blue-600">
                        Upload photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png"
                          className="hidden"
                          onChange={(event) =>
                            uploadActivityImage(
                              day._id,
                              activity._id,
                              event.target.files?.[0]
                            )
                          }
                        />
                      </label>
                      <button
                        onClick={() => deleteActivity(day._id, activity._id)}
                        className="text-sm text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  value={activityNames[day._id] || ''}
                  onChange={(e) =>
                    setActivityNames({
                      ...activityNames,
                      [day._id]: e.target.value,
                    })
                  }
                  placeholder="Activity name"
                  className="min-w-0 flex-1 rounded-lg border p-2"
                />
                <input
                  type="number"
                  min="0"
                  value={activityCosts[day._id] || ''}
                  onChange={(e) =>
                    setActivityCosts({
                      ...activityCosts,
                      [day._id]: e.target.value,
                    })
                  }
                  placeholder="Cost (USD)"
                  className="w-32 rounded-lg border p-2"
                />
                <button
                  onClick={() => addActivity(day._id)}
                  className="rounded-lg bg-gray-900 px-4 py-2 text-white"
                >
                  Add activity
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-xl border border-dashed p-8 text-center text-gray-500">
            No days yet. Add your first destination above.
          </p>
        )}
      </section>
    </main>
  );
}

export default function ItineraryEditor() {
  return (
    <Suspense fallback={<main className="p-8">Loading trip editor...</main>}>
      <ItineraryEditorContent />
    </Suspense>
  );
}