import type { Temporal } from './shared/temporal';
import { assertSameDomain } from './shared/compare';
import { calendarDate, type Dated } from './shared/calendarFields';
import { daysIntoWeek, type WeekOptions } from './shared/week';

/**
 * Returns true if both datetimes fall in the same week.
 * Weeks start on Monday (ISO 8601) unless `weekStartsOn` says otherwise.
 *
 * Instant inputs are converted to UTC. For ZonedDateTime inputs, their
 * timezone is preserved. Convert to a common timezone before calling if
 * you need to compare from a specific perspective.
 *
 * PlainDate inputs are compared as they are, with no timezone. Mixing a PlainDate with a
 * timestamp throws a TypeError.
 *
 * @param date1 - First datetime (Instant or ZonedDateTime) or PlainDate
 * @param date2 - Second value, of the same kind
 * @param options - `weekStartsOn`: 1 = Monday (default) … 7 = Sunday
 * @returns true if both dates are in the same week, false otherwise
 *
 * @example
 * ```ts
 * // Same timezone, same week (both in week 4 of 2025)
 * const monday = Temporal.ZonedDateTime.from('2025-01-20T08:00:00+00:00[UTC]'); // Monday, Week 4
 * const sunday = Temporal.ZonedDateTime.from('2025-01-26T23:59:59+00:00[UTC]'); // Sunday, Week 4
 *
 * isSameWeek(monday, sunday); // true
 * ```
 *
 * @example
 * ```ts
 * // Same timezone, different weeks
 * const week3 = Temporal.ZonedDateTime.from('2025-01-19T23:59:59+00:00[UTC]'); // Sunday, Week 3
 * const week4 = Temporal.ZonedDateTime.from('2025-01-20T00:00:00+00:00[UTC]'); // Monday, Week 4
 *
 * isSameWeek(week3, week4); // false
 * ```
 *
 * @example
 * ```ts
 * // Different timezones - compares their local calendar weeks
 * const ny = Temporal.ZonedDateTime.from('2025-01-26T23:00:00-05:00[America/New_York]');
 * const tokyo = Temporal.ZonedDateTime.from('2025-01-27T13:00:00+09:00[Asia/Tokyo]');
 *
 * // Same instant, different local weeks from each person's perspective
 * isSameWeek(ny, tokyo); // false (Week 4 Sun in NY, Week 5 Mon in Tokyo)
 *
 * // Convert to UTC to compare in UTC timezone
 * isSameWeek(ny.withTimeZone('UTC'), tokyo.withTimeZone('UTC')); // true (both Week 5 in UTC)
 *
 * // Convert to NY timezone to compare from NY perspective
 * isSameWeek(ny, tokyo.withTimeZone('America/New_York')); // true (both Week 4 in NY)
 * ```
 *
 * @example
 * ```ts
 * // Instant inputs are converted to UTC
 * const instant1 = Temporal.Instant.from('2025-01-20T00:00:00Z'); // Monday, Week 4
 * const instant2 = Temporal.Instant.from('2025-01-26T23:59:59Z'); // Sunday, Week 4
 *
 * isSameWeek(instant1, instant2); // true (both Week 4 2025 in UTC)
 * ```
 *
 * @example
 * ```ts
 * // ISO week years can differ from calendar years
 * // December 29, 2024 is in Week 52 of 2024
 * const dec29 = Temporal.ZonedDateTime.from('2024-12-29T12:00:00+00:00[UTC]');
 * // January 5, 2025 is in Week 1 of 2025
 * const jan5 = Temporal.ZonedDateTime.from('2025-01-05T12:00:00+00:00[UTC]');
 *
 * isSameWeek(dec29, jan5); // false (different ISO weeks)
 * ```
 *
 * @example
 * ```ts
 * // Weeks that start on Sunday
 * const saturday = Temporal.ZonedDateTime.from('2025-01-25T12:00:00+00:00[UTC]');
 * const sunday = Temporal.ZonedDateTime.from('2025-01-26T12:00:00+00:00[UTC]');
 *
 * isSameWeek(saturday, sunday); // true
 * isSameWeek(saturday, sunday, { weekStartsOn: 7 }); // false
 * ```
 */
export function isSameWeek(
  date1: Temporal.Instant | Temporal.ZonedDateTime,
  date2: Temporal.Instant | Temporal.ZonedDateTime,
  options?: WeekOptions
): boolean;
/** Returns true if two PlainDates fall in the same week. */
export function isSameWeek(
  date1: Temporal.PlainDate,
  date2: Temporal.PlainDate,
  options?: WeekOptions
): boolean;
export function isSameWeek(date1: Dated, date2: Dated, options?: WeekOptions): boolean {
  assertSameDomain(date1, date2);
  const [start1, start2] = [date1, date2].map((value) => {
    const date = calendarDate(value).withCalendar('iso8601');
    return date.subtract({ days: daysIntoWeek(date.dayOfWeek, options) }).toString();
  });
  return start1 === start2;
}
