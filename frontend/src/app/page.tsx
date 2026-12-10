import Link from 'next/link';

export default function Home() {
  const features = [
    { title: 'Search Flights', href: '/flights', desc: 'Find and book flights worldwide.', color: 'bg-blue-50 text-blue-700' },
    { title: 'Find Hotels', href: '/hotels', desc: 'Discover and book your perfect stay.', color: 'bg-green-50 text-green-700' },
    { title: 'Plan Itineraries', href: '/itineraries', desc: 'Create day-by-day travel plans.', color: 'bg-purple-50 text-purple-700' },
    { title: 'Travel Blog', href: '/blog', desc: 'Read stories from other travelers.', color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
          Plan your next great adventure
        </h1>
        <p className="mt-4 text-xl text-gray-600 max-w-2xl mx-auto">
          Book flights, find hotels, plan itineraries, and share your travel stories — all in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {features.map((f) => (
          <Link
            key={f.title}
            href={f.href}
            className={`block p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition ${f.color}`}
          >
            <h2 className="text-2xl font-bold mb-2">{f.title}</h2>
            <p className="opacity-80">{f.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}