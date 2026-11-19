import { BadRequestException } from '@nestjs/common';

/** Dates are exchanged as plain calendar days: "YYYY-MM-DD". */
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-01" -> Date at 00:00 UTC. Rejects impossible dates such as 2026-02-31. */
export function parseDay(value: string, field = 'date'): Date {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    throw new BadRequestException(`${field} must be in YYYY-MM-DD format`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`${field} is not a valid calendar date`);
  }
  return date;
}

export function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function nightsBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

/** Half-open ranges [start, end): back-to-back ranges do NOT overlap. */
export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** A search/booking stay (HTL-11 / HTL-18 rules): check-out after check-in, check-in not in the past. */
export function parseStay(checkIn: string, checkOut: string) {
  const from = parseDay(checkIn, 'checkIn');
  const to = parseDay(checkOut, 'checkOut');
  if (to <= from) throw new BadRequestException('checkOut must be after checkIn');
  if (from < todayUtc()) throw new BadRequestException('checkIn cannot be in the past');
  return { checkIn: from, checkOut: to, nights: nightsBetween(from, to) };
}

/** A moderator date range (availability / blocking): end after start. Past dates are allowed. */
export function parseRange(startDate: string, endDate: string) {
  const start = parseDay(startDate, 'startDate');
  const end = parseDay(endDate, 'endDate');
  if (end <= start) throw new BadRequestException('endDate must be after startDate');
  return { start, end };
}

/** True when the union of the given ranges fully covers [start, end). */
export function isCovered(
  ranges: { startDate: Date; endDate: Date }[],
  start: Date,
  end: Date,
): boolean {
  const sorted = [...ranges].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  let cursor = start;
  for (const range of sorted) {
    if (range.startDate > cursor) break; // a gap: some night is not covered
    if (range.endDate > cursor) cursor = range.endDate;
    if (cursor >= end) return true;
  }
  return cursor >= end;
}