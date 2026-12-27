import { type Temporal, isPlainDate } from './temporal';
import { assertSameDomain } from './compare';
import { normalizeTemporalInput } from './normalizeTemporalInput';

export type Dated = Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate;

/**
 * @internal
 * A value with calendar fields: a PlainDate as is, a ZonedDateTime in its own timezone, an
 * Instant in UTC.
 */
export function withCalendarFields(value: Dated): Temporal.PlainDate | Temporal.ZonedDateTime {
  return isPlainDate(value) ? value : normalizeTemporalInput(value);
}

/**
 * @internal
 * Two values with calendar fields in one calendar: their own when they share it, ISO when they
 * differ. Throws when one is a PlainDate and the other a timestamp.
 */
export function pairWithCalendarFields(
  a: Dated,
  b: Dated
): [Temporal.PlainDate | Temporal.ZonedDateTime, Temporal.PlainDate | Temporal.ZonedDateTime] {
  assertSameDomain(a, b);
  const [first, second] = [withCalendarFields(a), withCalendarFields(b)];
  return first.calendarId === second.calendarId
    ? [first, second]
    : [first.withCalendar('iso8601'), second.withCalendar('iso8601')];
}

/**
 * @internal
 * The calendar date of a value: a timestamp's date in its own timezone, UTC for an Instant.
 */
export function calendarDate(value: Dated): Temporal.PlainDate {
  const dated = withCalendarFields(value);
  return isPlainDate(dated) ? dated : dated.toPlainDate();
}
