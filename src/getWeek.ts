import type { Temporal } from './shared/temporal';
import { calendarDate } from './shared/calendarFields';
import { daysIntoWeek, type WeekOptions } from './shared/week';

/** Options for `getWeek`. */
export interface GetWeekOptions extends WeekOptions {
  /**
   * The day of January that is always in week 1: 4 for ISO 8601, 1 for the week that contains
   * 1 January, as calendars in the United States number them.
   * @default 4
   */
  firstWeekContainsDate?: 1 | 4;
}

/**
 * Returns the week number (1-53) of a datetime or date.
 *
 * By default these are ISO 8601 weeks: they start on Monday, and week 1 is the one that contains
 * 4 January. For weeks numbered as in the United States, pass
 * `{ weekStartsOn: 7, firstWeekContainsDate: 1 }`.
 *
 * Days around New Year can belong to a week of the year before or after, so don't pair the
 * result with `date.year`. For ISO weeks, pair it with Temporal's `date.yearOfWeek`.
 *
 * `Instant` inputs are read in UTC, `ZonedDateTime` inputs in their own timezone. Dates in other
 * calendars get the week number of the same day in the ISO calendar.
 *
 * @param input - A Temporal.Instant (UTC), Temporal.ZonedDateTime, or Temporal.PlainDate
 * @param options - `weekStartsOn` (default 1, Monday) and `firstWeekContainsDate` (default 4)
 * @returns The week number, from 1 to 53
 * @throws RangeError if `firstWeekContainsDate` is not 1 or 4
 *
 * @example
 * ```ts
 * getWeek(Temporal.PlainDate.from('2026-05-14')); // 20
 * getWeek(Temporal.PlainDate.from('2027-01-01')); // 53 (still the last week of 2026)
 * ```
 *
 * @example
 * ```ts
 * const unitedStates = { weekStartsOn: 7, firstWeekContainsDate: 1 } as const;
 * getWeek(Temporal.PlainDate.from('2027-01-01'), unitedStates); // 1
 * ```
 */
export function getWeek(
  input: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate,
  options?: GetWeekOptions
): number {
  const firstWeekContainsDate = options?.firstWeekContainsDate ?? 4;
  if (firstWeekContainsDate !== 1 && firstWeekContainsDate !== 4) {
    throw new RangeError(`firstWeekContainsDate must be 1 or 4, got ${firstWeekContainsDate}`);
  }
  const date = calendarDate(input).withCalendar('iso8601');
  const dayThatDecidesTheYear = date.add({
    days: 7 - firstWeekContainsDate - daysIntoWeek(date.dayOfWeek, options)
  });
  return Math.ceil(dayThatDecidesTheYear.dayOfYear / 7);
}
