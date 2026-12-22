import type { Temporal } from './temporal';

const MAX_CACHED_FORMATTERS = 50;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options]);
  let formatter = formatters.get(key);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, options);
    if (formatters.size >= MAX_CACHED_FORMATTERS) formatters.clear();
    formatters.set(key, formatter);
  }
  return formatter;
}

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
    formatterFor(locale, {
      ...options,
      timeZone: value.timeZoneId,
      calendar: value.calendarId === 'iso8601' ? 'gregory' : value.calendarId
    })
      .formatToParts(value.epochMilliseconds)
      .find(({ type }) => type === part)?.value ?? ''
  );
}
