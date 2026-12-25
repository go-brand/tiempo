import type { Temporal } from './temporal';
import { dateTimeFormat } from './cachedIntl';

/**
 * @internal
 * One localized part of a moment, such as its month name. ISO dates are read in the Gregorian
 * calendar, because numeric tokens print Gregorian fields whatever the locale's own calendar is.
 */
export function intlPart(
  value: Temporal.ZonedDateTime,
  part: Intl.DateTimeFormatPartTypes,
  options: Intl.DateTimeFormatOptions,
  locale: string
): string {
  return (
    dateTimeFormat(locale, {
      ...options,
      timeZone: value.timeZoneId,
      calendar: value.calendarId === 'iso8601' ? 'gregory' : value.calendarId
    })
      .formatToParts(value.epochMilliseconds)
      .find(({ type }) => type === part)?.value ?? ''
  );
}
