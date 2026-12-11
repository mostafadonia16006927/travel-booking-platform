
import Link from 'next/link';
import type { HotelSummary } from '../lib/types';

interface HotelCardProps {
  hotel: HotelSummary;
  searchQuery?: string;
}

function formatPrice(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function HotelCard({ hotel, searchQuery }: HotelCardProps) {
  const href = `/hotels/${hotel.id}${searchQuery ? `?${searchQuery}` : ''}`;
  const image = hotel.photos?.[0];

  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-teal-300"
    >
      <div className="flex flex-col sm:flex-row">

        {/* Hotel Image */}
        <div className="relative h-56 w-full overflow-hidden bg-slate-100 sm:h-auto sm:min-h-[250px] sm:w-[40%]">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={hotel.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 text-slate-400">
              <span className="text-5xl">🏨</span>
              <span className="text-sm font-medium">Hotel photo unavailable</span>
            </div>
          )}

          {/* Availability Badge */}
          <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
            {hotel.availableRoomsCount > 0 ? 'Available' : 'Sold out'}
          </span>
        </div>

        {/* Hotel Information */}
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">

          <div>
            {/* Name and Stars */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-xl font-bold text-slate-900 transition-colors group-hover:text-teal-700">
                  {hotel.name}
                </h3>

                <div className="mt-2 flex items-center gap-1 text-sm text-amber-500">
                  <span aria-label={`${hotel.starClass} star hotel`}>
                    {'★'.repeat(Math.max(0, hotel.starClass || 0))}
                  </span>
                  <span className="ml-1 text-xs font-medium text-slate-500">
                    {hotel.starClass} Star Hotel
                  </span>
                </div>
              </div>

              {hotel.ratingsCount > 0 && (
                <div className="rounded-xl bg-teal-50 px-3 py-2 text-center">
                  <div className="text-lg font-bold text-teal-700">
                    {hotel.averageRating.toFixed(1)}
                    <span className="text-xs">/5</span>
                  </div>
                  <div className="text-xs text-teal-600">
                    {hotel.ratingsCount}{' '}
                    {hotel.ratingsCount === 1 ? 'review' : 'reviews'}
                  </div>
                </div>
              )}
            </div>

            {/* Location */}
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <span>📍</span>
              {hotel.city}, {hotel.country}
            </p>

            {/* Rating when no reviews */}
            {hotel.ratingsCount === 0 && (
              <p className="mt-2 text-sm text-slate-400">
                No guest reviews yet
              </p>
            )}

            {/* Amenities */}
            {hotel.amenities?.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Hotel amenities
                </p>

                <div className="flex flex-wrap gap-2">
                  {hotel.amenities.slice(0, 4).map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600"
                    >
                      {amenity}
                    </span>
                  ))}

                  {hotel.amenities.length > 4 && (
                    <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700">
                      +{hotel.amenities.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Price and Details */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Starting price · per night
                </p>

                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  EGP {formatPrice(hotel.cheapestPricePerNight)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {hotel.availableRoomsCount}{' '}
                  {hotel.availableRoomsCount === 1 ? 'room' : 'rooms'} available
                </p>
              </div>

              <span
                className={`inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold transition-colors ${
                  hotel.availableRoomsCount > 0
                    ? 'bg-teal-600 text-white group-hover:bg-teal-700'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {hotel.availableRoomsCount > 0
                  ? 'View Details →'
                  : 'View Hotel'}
              </span>

            </div>
          </div>

        </div>
      </div>
    </Link>
  );
}
