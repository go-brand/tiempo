import { Temporal, isPlainDate } from './temporal';
import { normalizeTemporalInput } from './normalizeTemporalInput';

/**
 * @internal
 * Saturday (6) and Sunday (7) in Temporal's Monday-based dayOfWeek.
 */
export function isWeekendDay(dayOfWeek: number): boolean {
  return dayOfWeek >= 6;
}

/**
 * @internal
 * Adds days counting only Monday–Friday to an ISO calendar date.
 */
function addWeekdays(start: Temporal.PlainDate, days: number): Temporal.PlainDate {
  if (!Number.isInteger(days)) {
    throw new RangeError('Business day counts must be integers');
  }
  const step = days < 0 ? -1 : 1;
  // Any 7 consecutive days hold exactly 5 weekdays, so jump whole weeks. Keep
  // at least one business day to walk so a weekend landing is never returned.
  const fullWeeks = Math.max(0, Math.trunc((Math.abs(days) - 1) / 5));
  let result = start.add({ days: step * fullWeeks * 7 });
  for (let remaining = Math.abs(days) - fullWeeks * 5; remaining > 0;) {
    result = result.add({ days: step });
    if (!isWeekendDay(result.dayOfWeek)) remaining--;
  }
  return result;
}

/**
 * @internal
 * The calendar date of a value as an ISO PlainDate from this library's
 * Temporal implementation. Instant uses UTC; ZonedDateTime uses its timezone.
 */
export function isoDate(
  input: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate
): Temporal.PlainDate {
  const date = isPlainDate(input) ? input : normalizeTemporalInput(input).toPlainDate();
  return Temporal.PlainDate.from(date.toString()).withCalendar('iso8601');
}

/**
 * @internal
 * How many calendar days lie between the input's date and the date `days`
 * business days away, skipping weekends and holidays. Holidays are matched by
 * ISO date; those on weekends are already skipped. Callers move the input by
 * this many days, so time of day and timezone carry over as in addDays.
 */
export function businessDayOffset(
  start: Temporal.ZonedDateTime | Temporal.PlainDate,
  days: number,
  holidays: readonly Temporal.PlainDate[]
): number {
  const from = isoDate(start);
  return from.until(targetDate(from, days, holidays)).days;
}

function targetDate(
  start: Temporal.PlainDate,
  days: number,
  holidays: readonly Temporal.PlainDate[]
): Temporal.PlainDate {
  let result = addWeekdays(start, days);
  const dates = weekdayHolidays(holidays);
  if (dates.length === 0 || days === 0) return result;

  // Each holiday passed over pushes the result one more business day along.
  // Repeat until a stretch passes no holiday, which also leaves the result off one.
  const step = days < 0 ? -1 : 1;
  for (let from = start; ;) {
    const to = result;
    const skipped = dates.filter((date) =>
      step > 0
        ? Temporal.PlainDate.compare(date, from) > 0 && Temporal.PlainDate.compare(date, to) <= 0
        : Temporal.PlainDate.compare(date, from) < 0 && Temporal.PlainDate.compare(date, to) >= 0
    ).length;
    if (skipped === 0) return result;
    from = to;
    result = addWeekdays(result, step * skipped);
  }
}

/**
 * @internal
 * Distinct holidays that fall Monday–Friday, as ISO PlainDates.
 */
export function weekdayHolidays(holidays: readonly Temporal.PlainDate[]): Temporal.PlainDate[] {
  const unique = new Map<string, Temporal.PlainDate>();
  for (const holiday of holidays) {
    const date = isoDate(holiday);
    if (!isWeekendDay(date.dayOfWeek)) unique.set(date.toString(), date);
  }
  return [...unique.values()];
}
