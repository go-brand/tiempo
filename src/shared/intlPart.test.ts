import { describe, expect, it, vi } from 'vitest';
import { format } from '../format';
import { formatPlainDate } from '../formatPlainDate';
import { parse } from '../parse';
import { Temporal } from './temporal';

const date = Temporal.PlainDate.from('2025-01-20');
const locales = ['en-US', 'es-ES', 'ja-JP', 'ar-EG', 'fa-IR', 'th-TH'];

describe('localized names of ISO dates', () => {
  it.each(locales)('are Gregorian in %s, like the numeric tokens', (locale) => {
    for (let month = 1; month <= 12; month++) {
      const value = date.with({ month });
      const expected = new Intl.DateTimeFormat(locale, {
        month: 'long',
        calendar: 'gregory',
        timeZone: 'UTC'
      })
        .formatToParts(value.toZonedDateTime('UTC').epochMilliseconds)
        .find((part) => part.type === 'month')?.value;

      expect(formatPlainDate(value, 'MMMM', { locale })).toBe(expected);
      expect(format(value.toZonedDateTime('UTC'), 'MMMM', { locale })).toBe(expected);
    }
  });

  it.each(locales)('are read back by parse in %s', (locale) => {
    const pattern = 'EEEE d MMMM yyyy';
    for (let month = 1; month <= 12; month++) {
      const value = date.with({ month });
      const text = formatPlainDate(value, pattern, { locale });
      expect(parse(text, pattern, { locale }).toString()).toBe(value.toString());
    }
  });

  it('keep the calendar of a non-ISO date', () => {
    expect(formatPlainDate(date.withCalendar('buddhist'), 'y G', { locale: 'en-US' })).toBe(
      '2568 BE'
    );
  });
});

describe('formatter reuse', () => {
  it('builds one formatter for repeated calls', () => {
    const DateTimeFormat = Intl.DateTimeFormat;
    const build = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
      ...args: ConstructorParameters<typeof DateTimeFormat>
    ) {
      return new DateTimeFormat(...args);
    });
    try {
      for (let day = 1; day <= 20; day++) {
        formatPlainDate(date.with({ day }), 'MMMM', { locale: 'nl-BE' });
      }
      expect(build.mock.calls.filter(([locale]) => locale === 'nl-BE')).toHaveLength(1);
    } finally {
      build.mockRestore();
    }
  });

  it('stays correct when more timezones are used than the cache holds', () => {
    const instant = Temporal.Instant.from('2025-01-31T12:00:00Z');
    const timeZones = Intl.supportedValuesOf('timeZone').slice(0, 120);
    const render = () => timeZones.map((timeZone) => format(instant, 'EEEE', { timeZone }));
    const expected = timeZones.map((timeZone) =>
      new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(
        instant.epochMilliseconds
      )
    );
    expect(render()).toEqual(expected);
    expect(render()).toEqual(expected);
  });
});
