import Link from 'next/link';

export default function Home() {
  const features = [
    { title: 'Search Flights', href: '/flights', desc: 'Compare fares and book flights worldwide.', icon: '✈️', color: 'from-blue-500 to-blue-700' },
    { title: 'Find Hotels', href: '/hotels', desc: 'Discover the perfect stay for your trip.', icon: '🏨', color: 'from-teal-500 to-teal-700' },
    { title: 'Plan Itineraries', href: '/itineraries', desc: 'Create day-by-day plans and track your budget.', icon: '🗺️', color: 'from-purple-500 to-purple-700' },
    { title: 'Travel Blog', href: '/blog', desc: 'Read stories and tips from other travelers.', icon: '📝', color: 'from-amber-500 to-amber-700' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-blue-50 opacity-70"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 text-center">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Your journey starts <br />
            <span className="text-teal-600">right here.</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto">
            Book flights, find hotels, plan itineraries, and share your travel stories — all in one beautifully simple platform.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/flights" className="px-8 py-3.5 rounded-xl bg-teal-600 text-white font-semibold shadow-lg shadow-teal-500/20 hover:bg-teal-700 hover:-translate-y-0.5 transition-all">
              Find a Flight
            </Link>
            <Link href="/hotels" className="px-8 py-3.5 rounded-xl bg-white text-slate-900 font-semibold border border-slate-200 shadow-sm hover:bg-slate-50 hover:-translate-y-0.5 transition-all">
              Book a Hotel
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Everything you need to travel smarter</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              className="group relative bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${f.color} opacity-10 rounded-bl-full`}></div>
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-teal-600 transition-colors">
                {f.title}
              </h3>
              <p className="text-slate-600 leading-relaxed">{f.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        © 2026 TravelPlatform. Built for Software Project I.
      </footer>
    </div>
  );
}