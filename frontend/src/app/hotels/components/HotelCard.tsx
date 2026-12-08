import Link from 'next/link';
import type { HotelSummary } from '../lib/types';
import styles from './hotels.module.css';

interface HotelCardProps {
  hotel: HotelSummary;
  /** Search context (checkIn, checkOut, guests, rooms) passed on to the details page, e.g. "checkIn=2026-12-20&checkOut=..." */
  searchQuery?: string;
}

function formatPrice(value: number) {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** One hotel in the search results. The whole card links to the hotel details page. */
export default function HotelCard({ hotel, searchQuery }: HotelCardProps) {
  const href = `/hotels/${hotel.id}${searchQuery ? `?${searchQuery}` : ''}`;
  const image = hotel.photos?.[0];

  return (
    <Link href={href} className={styles.card}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={hotel.name} className={styles.cardImage} />
      ) : (
        <div className={styles.cardPlaceholder}>No photo available</div>
      )}

      <div className={styles.cardBody}>
        <h3 className={styles.cardName}>{hotel.name}</h3>
        <span className={styles.stars} aria-label={`${hotel.starClass} star hotel`}>
          {'★'.repeat(hotel.starClass)}
        </span>
        <span className={styles.muted}>
          {hotel.city}, {hotel.country}
        </span>
        <span className={styles.muted}>
          {hotel.ratingsCount > 0
            ? `Rating ${hotel.averageRating.toFixed(1)} / 5 (${hotel.ratingsCount} ${hotel.ratingsCount === 1 ? 'rating' : 'ratings'})`
            : 'No ratings yet'}
        </span>

        {hotel.amenities?.length > 0 && (
          <div className={styles.tags}>
            {hotel.amenities.slice(0, 4).map((amenity) => (
              <span key={amenity} className={styles.tag}>
                {amenity}
              </span>
            ))}
          </div>
        )}

        <div className={styles.price}>
          {formatPrice(hotel.cheapestPricePerNight)} <span className={styles.priceNote}>per night, from</span>
        </div>
        <span className={styles.muted}>
          {hotel.availableRoomsCount} {hotel.availableRoomsCount === 1 ? 'room' : 'rooms'} available
        </span>
      </div>
    </Link>
  );
}
