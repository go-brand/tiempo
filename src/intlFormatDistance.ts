import { type Temporal, isPlainDate } from './shared/temporal';
import { differenceInDays } from './differenceInDays.js';
import { differenceInHours } from './differenceInHours.js';
import { differenceInMinutes } from './differenceInMinutes.js';
import { differenceInMonths } from './differenceInMonths.js';
import { differenceInSeconds } from './differenceInSeconds.js';
import { differenceInWeeks } from './differenceInWeeks.js';
import { differenceInYears } from './differenceInYears.js';
import { cachedIntl } from './shared/cachedIntl.js';
import { compare } from './shared/compare.js';
import { normalizeTemporalInput } from './shared/normalizeTemporalInput.js';

const relativeTimeFormat = cachedIntl(
  (locale, options: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(locale, options)
);

/** Options for `intlFormatDistance`. */
export interface IntlFormatDistanceOptions {
  /**
   * The unit to force formatting in. If not specified, the unit will be automatically selected.
   * Singular and plural names (`day`, `days`) mean the same.
   */
  unit?: Intl.RelativeTimeFormatUnit;
  /**
   * The locale to use for formatting. Defaults to the system locale.
   */
  locale?: string | string[];
  /**
   * The locale matching algorithm to use.
   */
  localeMatcher?: 'best fit' | 'lookup';
  /**
   * Whether to use numeric values always, or use special strings like "yesterday", "tomorrow", etc.
   * Defaults to 'auto'.
   */
  numeric?: 'always' | 'auto';
  /**
   * The formatting style to use.
   */
  style?: 'long' | 'short' | 'narrow';
}

/**
 * Formats the distance between two dates as a human-readable, internationalized string.
 *
 * The function automatically picks the most appropriate unit based on the distance between dates.
 * For example, if the distance is a few hours, it returns "in X hours". If the distance is a few
 * months, it returns "in X months".
 *
 * You can force a specific unit using the `options.unit` parameter.
 *
 * @param laterDate - The later date to compare
 * @param earlierDate - The earlier date to compare with
 * @param options - Formatting options
 * @returns The formatted distance string
 *
 * @example
 * ```typescript
 * const later = Temporal.Instant.from('2024-01-01T12:00:00Z');
 * const earlier = Temporal.Instant.from('2024-01-01T11:00:00Z');
 *
 * intlFormatDistance(later, earlier);
 * // => 'in 1 hour'
 *
 * intlFormatDistance(earlier, later);
 * // => '1 hour ago'
 * ```
 *
 * @example
 * ```typescript
 * // Force a specific unit
 * const later = Temporal.Instant.from('2025-01-01T00:00:00Z');
 * const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
 *
 * intlFormatDistance(later, earlier, { unit: 'quarter' });
 * // => 'in 4 quarters'
 * ```
 *
 * @example
 * ```typescript
 * // Use a different locale
 * const later = Temporal.Instant.from('2024-01-01T12:00:00Z');
 * const earlier = Temporal.Instant.from('2024-01-01T11:00:00Z');
 *
 * intlFormatDistance(later, earlier, { locale: 'es' });
 * // => 'dentro de 1 hora'
 * ```
 *
 * @example
 * ```typescript
 * // Use numeric: 'always' to avoid special strings
 * const later = Temporal.Instant.from('2024-01-02T00:00:00Z');
 * const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
 *
 * intlFormatDistance(later, earlier, { numeric: 'auto' });
 * // => 'tomorrow'
 *
 * intlFormatDistance(later, earlier, { numeric: 'always' });
 * // => 'in 1 day'
 * ```
 */
export function intlFormatDistance(
  laterDate: Temporal.Instant | Temporal.ZonedDateTime,
  earlierDate: Temporal.Instant | Temporal.ZonedDateTime,
  options?: IntlFormatDistanceOptions
): string;
/**
 * Formats the distance between two PlainDates, in days or larger units. The same date is "today".
 */
export function intlFormatDistance(
  laterDate: Temporal.PlainDate,
  earlierDate: Temporal.PlainDate,
  options?: IntlFormatDistanceOptions
): string;
export function intlFormatDistance(
  laterDate: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate,
  earlierDate: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate,
  options?: IntlFormatDistanceOptions
): string {
  if (isPlainDate(laterDate) || isPlainDate(earlierDate)) {
    if (!isPlainDate(laterDate) || !isPlainDate(earlierDate)) {
      throw new TypeError('PlainDate distances require two PlainDate values');
    }
    const unit = singularUnit(options?.unit);
    if (unit === 'hour' || unit === 'minute' || unit === 'second') {
      throw new RangeError(`PlainDate has no time, so its distance cannot be in ${unit}s`);
    }
    return formatDistance(
      laterDate.toZonedDateTime('UTC'),
      earlierDate.toZonedDateTime('UTC'),
      unit ?? (compare(laterDate, earlierDate) === 0 ? 'day' : undefined),
      options
    );
  }
  return formatDistance(
    normalizeTemporalInput(laterDate),
    normalizeTemporalInput(earlierDate),
    singularUnit(options?.unit),
    options
  );
}

function singularUnit(
  unit: Intl.RelativeTimeFormatUnit | undefined
): Intl.RelativeTimeFormatUnitSingular | undefined {
  // SAFETY: Intl's plural units are its singular units plus a final "s".
  return unit?.replace(/s$/, '') as Intl.RelativeTimeFormatUnitSingular | undefined;
}

function formatDistance(
  zoned1: Temporal.ZonedDateTime,
  zoned2: Temporal.ZonedDateTime,
  requestedUnit: Intl.RelativeTimeFormatUnitSingular | undefined,
  options: IntlFormatDistanceOptions | undefined
): string {
  // Determine unit if not specified
  let unit = requestedUnit;
  if (!unit) {
    const absSeconds = Math.abs(differenceInSeconds(zoned1, zoned2));
    const absMinutes = Math.abs(differenceInMinutes(zoned1, zoned2));
    const absHours = Math.abs(differenceInHours(zoned1, zoned2));
    // calendar units were fractional pre-2.x; sub-day units stay truncated so Math.round below is a no-op
    const absDays = Math.abs(differenceInDays(zoned1, zoned2, { fractional: true }));
    const absWeeks = Math.abs(differenceInWeeks(zoned1, zoned2, { fractional: true }));
    const absMonths = Math.abs(differenceInMonths(zoned1, zoned2, { fractional: true }));

    if (absSeconds < 60) {
      unit = 'second';
    } else if (absMinutes < 60) {
      unit = 'minute';
    } else if (absHours < 24) {
      unit = 'hour';
    } else if (absDays < 7) {
      unit = 'day';
    } else if (absWeeks < 4) {
      unit = 'week';
    } else if (absMonths < 12) {
      unit = 'month';
    } else {
      unit = 'year';
    }
  }

  // Calculate value for the selected unit
  let value: number;
  switch (unit) {
    case 'second':
      value = Math.round(differenceInSeconds(zoned1, zoned2));
      break;
    case 'minute':
      value = Math.round(differenceInMinutes(zoned1, zoned2));
      break;
    case 'hour':
      value = Math.round(differenceInHours(zoned1, zoned2));
      break;
    // calendar units were fractional pre-2.x; sub-day units stay truncated so Math.round is a no-op
    case 'day':
      value = Math.round(differenceInDays(zoned1, zoned2, { fractional: true }));
      break;
    case 'week':
      value = Math.round(differenceInWeeks(zoned1, zoned2, { fractional: true }));
      break;
    case 'month':
      value = Math.round(differenceInMonths(zoned1, zoned2, { fractional: true }));
      break;
    case 'quarter':
      value = Math.round(differenceInMonths(zoned1, zoned2, { fractional: true }) / 3);
      break;
    case 'year':
      value = Math.round(differenceInYears(zoned1, zoned2, { fractional: true }));
      break;
  }

  // Format using Intl.RelativeTimeFormat
  const formatter = relativeTimeFormat(options?.locale, {
    localeMatcher: options?.localeMatcher,
    numeric: options?.numeric ?? 'auto',
    style: options?.style
  });

  return formatter.format(value, unit);
}
