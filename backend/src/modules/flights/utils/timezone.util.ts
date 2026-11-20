import { BadRequestException } from '@nestjs/common';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function dateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]));
}

export function validateTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
  } catch {
    throw new BadRequestException(`Invalid IANA time zone: ${timeZone}`);
  }
}

/** Convert a local wall-clock date/time in an IANA zone into the UTC instant stored on flights. */
export function localDateTimeToUtc(localDateTime: string, timeZone: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(localDateTime);
  if (!match) throw new BadRequestException('Use local date and time in YYYY-MM-DDTHH:mm[:ss] format');
  validateTimeZone(timeZone);
  const [, y, m, d, hh, mm, ss = '0'] = match;
  const target = Date.UTC(+y, +m - 1, +d, +hh, +mm, +ss);
  let guess = target;
  for (let i = 0; i < 4; i += 1) {
    const p = dateParts(new Date(guess), timeZone);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const delta = target - represented;
    guess += delta;
    if (delta === 0) break;
  }
  const result = new Date(guess);
  const p = dateParts(result, timeZone);
  if (p.year !== +y || p.month !== +m || p.day !== +d || p.hour !== +hh || p.minute !== +mm) {
    throw new BadRequestException('The requested local time does not exist in the airport time zone');
  }
  return result;
}

/** UTC interval covering a local calendar day at the departure airport. */
export function localDayRange(date: string, timeZone: string): { start: Date; end: Date } {
  if (!DATE_PATTERN.test(date)) throw new BadRequestException('Travel date must use YYYY-MM-DD');
  const next = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(next.getTime()) || next.toISOString().slice(0, 10) !== date) {
    throw new BadRequestException('Invalid travel date');
  }
  next.setUTCDate(next.getUTCDate() + 1);
  return {
    start: localDateTimeToUtc(`${date}T00:00`, timeZone),
    end: localDateTimeToUtc(`${next.toISOString().slice(0, 10)}T00:00`, timeZone),
  };
}

/** Parse explicit ISO offsets as instants; interpret offset-free schedule values at the airport. */
export function parseFlightInstant(value: string, timeZone: string): Date {
  if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(value)) {
    const instant = new Date(value);
    if (Number.isNaN(instant.getTime())) throw new BadRequestException('Invalid flight date and time');
    return instant;
  }
  return localDateTimeToUtc(value, timeZone);
}
