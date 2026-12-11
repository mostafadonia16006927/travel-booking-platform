export type Airport = {
  _id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  timeZone: string;
};

export type Airline = {
  _id: string;
  name: string;
  code: string;
  logoUrl?: string;
};

export type Cabin = {
  _id: string;
  cabinClass: 'economy' | 'premium_economy' | 'business' | 'first';
  capacity: number;
  price: number;
  currency: string;
  checkedBaggageKg?: number;
  carryOnBaggageKg?: number;
  availableSeats?: number;
};

export type Flight = {
  _id: string;
  airlineId?: string;
  flightNumber: string;
  departureAirportId?: string;
  arrivalAirportId?: string;
  departureAt: string;
  arrivalAt: string;
  durationMinutes?: number;
  stops: number;
  status: 'scheduled' | 'cancelled';
  aircraft?: string;
  airline?: Airline;
  departureAirport?: Airport;
  arrivalAirport?: Airport;
  cabins?: Cabin[];
  lowestPrice?: number;
  policy?: {
    allowCancellation?: boolean;
    standardCheckedBaggagePieces?: number;
    standardCheckedBaggageWeightKg?: number;
    terms?: string;
  };
};

export type PageResult<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const cabinLabels: Record<Cabin['cabinClass'], string> = {
  economy: 'Economy',
  premium_economy: 'Premium economy',
  business: 'Business',
  first: 'First class',
};

export function formatPrice(price: number, currency = 'USD') {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(price);
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${hours}h${remainder ? ` ${remainder}m` : ''}`;
}

export function formatAirport(airport?: Airport) {
  return airport ? `${airport.city} · ${airport.code}` : 'Airport';
}
