import { type Temporal, isInstant, isPlainDate } from './shared/temporal';
import { normalizeTemporalInput } from './shared/normalizeTemporalInput';
import type { Timezone } from './types';
import { formatPlainDate, type FormatPlainDateOptions } from './formatPlainDate';
import { formatDateToken } from './shared/formatDateToken';
import { formatPattern } from './shared/formatPattern';
import { intlPart } from './shared/intlPart';

/** Options for `format` with an Instant or ZonedDateTime. */
export interface FormatOptions {
  /** Locale for month and weekday names. @default 'en-US' */
  locale?: string;
  /** Timezone to format in. An Instant defaults to UTC and a ZonedDateTime to its own timezone. */
  timeZone?: Timezone;
}

/**
 * Format a Temporal.Instant, ZonedDateTime, or PlainDate using date-fns-like format tokens.
 * Uses Intl.DateTimeFormat for localized parts. PlainDate inputs delegate to
 * formatPlainDate and accept locale options only; no time or timezone is invented.
 *
 * @param input - A Temporal.Instant, Temporal.ZonedDateTime, or Temporal.PlainDate to format
 * @param formatStr - Format string using date-fns tokens (e.g., "yyyy-MM-dd HH:mm:ss")
 * @param options - Optional configuration for locale and timezone
 * @returns Formatted date string
 *
 * @example
 * ```typescript
 * const zoned = Temporal.ZonedDateTime.from("2025-01-20T15:00:00-05:00[America/New_York]");
 *
 * format(zoned, "yyyy-MM-dd"); // "2025-01-20"
 * format(zoned, "MMMM d, yyyy"); // "January 20, 2025"
 * format(zoned, "h:mm a"); // "3:00 PM"
 * format(zoned, "EEEE, MMMM do, yyyy 'at' h:mm a"); // "Monday, January 20th, 2025 at 3:00 PM"
 *
 * // With locale
 * format(zoned, "MMMM d, yyyy", { locale: "es-ES" }); // "enero 20, 2025"
 * ```
 */
export function format(
  input: Temporal.PlainDate,
  formatStr: string,
  options?: FormatPlainDateOptions & { timeZone?: never }
): string;
/**
 * Formats an Instant or ZonedDateTime. An Instant is formatted in UTC and a ZonedDateTime in its
 * own timezone, unless `options.timeZone` is given.
 */
export function format(
  input: Temporal.Instant | Temporal.ZonedDateTime,
  formatStr: string,
  options?: FormatOptions
): string;
export function format(
  input: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate,
  formatStr: string,
  options: FormatOptions = {}
): string {
  if (isPlainDate(input)) {
    if (options.timeZone !== undefined) {
      throw new TypeError('PlainDate formatting does not accept a timezone');
    }
    return formatPlainDate(input, formatStr, options);
  }
  const { locale = 'en-US', timeZone } = options;

  // Convert to ZonedDateTime, applying custom timezone if provided
  let zonedDateTime: Temporal.ZonedDateTime;
  if (timeZone) {
    // If custom timezone specified, convert via Instant
    const instant = isInstant(input) ? input : input.toInstant();
    zonedDateTime = instant.toZonedDateTimeISO(timeZone);
  } else {
    // No custom timezone: normalize to ZonedDateTime (Instant -> UTC, ZonedDateTime -> keep as-is)
    zonedDateTime = normalizeTemporalInput(input);
  }

  return formatPattern(
    formatStr,
    (token, hasDay) =>
      formatDateToken(token, zonedDateTime, locale, hasDay) ??
      formatTimeToken(token, zonedDateTime, locale)
  );
}

function formatTimeToken(
  token: string,
  zonedDateTime: Temporal.ZonedDateTime,
  locale: string
): string {
  switch (token) {
    // AM/PM (locale-aware; English widths applied only for ASCII AM/PM)
    case 'aaaaa': {
      const period = getDayPeriod(zonedDateTime, locale);
      if (isAsciiAmPm(period)) return isAm(period) ? 'a' : 'p';
      return period.charAt(0).toLowerCase();
    }
    case 'aaaa': {
      const period = getDayPeriod(zonedDateTime, locale);
      if (isAsciiAmPm(period)) return isAm(period) ? 'a.m.' : 'p.m.';
      return period;
    }
    case 'aaa':
      return getDayPeriod(zonedDateTime, locale).toLowerCase();
    case 'aa':
    case 'a':
      return getDayPeriod(zonedDateTime, locale);

    // Hour [0-23]
    case 'HH':
      return zonedDateTime.hour.toString().padStart(2, '0');
    case 'H':
      return zonedDateTime.hour.toString();

    // Hour [1-12]
    case 'hh': {
      const hour12 = zonedDateTime.hour % 12 || 12;
      return hour12.toString().padStart(2, '0');
    }
    case 'h': {
      const hour12 = zonedDateTime.hour % 12 || 12;
      return hour12.toString();
    }

    // Minute
    case 'mm':
      return zonedDateTime.minute.toString().padStart(2, '0');
    case 'm':
      return zonedDateTime.minute.toString();

    // Second
    case 'ss':
      return zonedDateTime.second.toString().padStart(2, '0');
    case 's':
      return zonedDateTime.second.toString();

    // Fractional seconds
    case 'SSS':
      return zonedDateTime.millisecond.toString().padStart(3, '0');
    case 'SS':
      return Math.floor(zonedDateTime.millisecond / 10)
        .toString()
        .padStart(2, '0');
    case 'S':
      return Math.floor(zonedDateTime.millisecond / 100).toString();

    // Timezone
    case 'XXXXX':
    case 'XXXX':
    case 'XXX':
    case 'XX':
    case 'X':
    case 'xxxxx':
    case 'xxxx':
    case 'xxx':
    case 'xx':
    case 'x':
      return formatTimezoneOffset(zonedDateTime, token);
    case 'zzzz':
      return intlPart(zonedDateTime, 'timeZoneName', { timeZoneName: 'long' }, locale);
    case 'zzz':
    case 'zz':
    case 'z':
      return intlPart(zonedDateTime, 'timeZoneName', { timeZoneName: 'short' }, locale);

    // Timestamps
    case 'T':
      return zonedDateTime.epochMilliseconds.toString();
    case 't':
      return Math.floor(zonedDateTime.epochMilliseconds / 1000).toString();

    default:
      return token;
  }
}

function formatTimezoneOffset(zonedDateTime: Temporal.ZonedDateTime, token: string): string {
  if (token[0] === 'X' && zonedDateTime.offsetNanoseconds === 0) return 'Z';

  // Temporal supplies integer HH:mm[:ss] fields. Widths 1–3 omit seconds;
  // widths 4–5 retain them when present, as specified by Unicode date tokens.
  const offset = token.length >= 4 ? zonedDateTime.offset : zonedDateTime.offset.slice(0, 6);
  if (token.length === 1 && offset.endsWith(':00')) return offset.slice(0, 3);
  return token.length === 3 || token.length === 5 ? offset : offset.replaceAll(':', '');
}

/**
 * Locale-correct day period (AM/PM equivalent) via Intl.formatToParts.
 * Returns the locale's own value, e.g. "AM"/"PM" (en), "p. m." (es), "午後" (ja).
 */
function getDayPeriod(zonedDateTime: Temporal.ZonedDateTime, locale: string): string {
  return intlPart(zonedDateTime, 'dayPeriod', { hour: 'numeric', hour12: true }, locale);
}

/** True when the day-period is recognizably ASCII AM/PM (so English widths apply). */
function isAsciiAmPm(period: string): boolean {
  const normalized = period.toUpperCase().replace(/[.\s]/g, '');
  return normalized === 'AM' || normalized === 'PM';
}

/** True for the AM half (only meaningful when isAsciiAmPm is true). */
function isAm(period: string): boolean {
  return period.toUpperCase().replace(/[.\s]/g, '').startsWith('A');
}
