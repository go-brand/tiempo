import { describe, it, expect } from 'vitest';
import { Temporal } from './shared/temporal';
import { intlFormatDistance } from './intlFormatDistance.js';

describe('intlFormatDistance', () => {
  describe('basic functionality', () => {
    it('returns "in 1 hour" for hour difference with Instant inputs', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 1 hour');
    });

    it('returns "1 hour ago" when laterDate is before earlierDate', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const result = intlFormatDistance(earlier, later);
      expect(result).toBe('1 hour ago');
    });

    it('returns "in X days" for day difference', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-05T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 4 days');
    });

    it('returns "in X months" for month difference', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-06-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 5 months');
    });

    it('returns "in X years" for year difference', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 2 years');
    });
  });

  describe('automatic unit selection', () => {
    it('uses seconds for < 60 seconds', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T10:00:45Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 45 seconds');
    });

    it('uses minutes for < 60 minutes', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T10:45:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 45 minutes');
    });

    it('uses hours for < 24 hours', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T20:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 10 hours');
    });

    it('uses days for < 7 days', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-05T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 4 days');
    });

    it('uses "tomorrow" for 1 day with numeric: auto', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-02T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('tomorrow');
    });

    it('uses weeks for < 4 weeks', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-15T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 2 weeks');
    });

    it('uses "next week" for 1 week with numeric: auto', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-08T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('next week');
    });

    it('uses months for < 12 months', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-06-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 5 months');
    });

    it('uses "next month" for 1 month with numeric: auto', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-02-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('next month');
    });

    it('uses years for >= 12 months', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 2 years');
    });

    it('uses "next year" for 1 year with numeric: auto', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2025-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('next year');
    });
  });

  describe('forced unit option', () => {
    it('forces quarters when specified', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2025-04-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'quarter' });
      expect(result).toBe('in 5 quarters');
    });

    it('forces seconds for large differences', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T10:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'second' });
      expect(result).toBe('in 36,000 seconds');
    });

    it('forces minutes when specified', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T02:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'minute' });
      expect(result).toBe('in 120 minutes');
    });
  });

  it.each(['second', 'minute', 'hour', 'day', 'week', 'month', 'quarter', 'year'] as const)(
    'reads the plural of %s as the same unit',
    (unit) => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-03-15T06:07:08Z');
      const options = { locale: 'en', numeric: 'always' } as const;

      expect(intlFormatDistance(later, earlier, { ...options, unit: `${unit}s` })).toBe(
        intlFormatDistance(later, earlier, { ...options, unit })
      );
    }
  );

  describe('locale option', () => {
    it('formats in Spanish when locale is "es"', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const result = intlFormatDistance(later, earlier, { locale: 'es' });
      expect(result).toBe('dentro de 1 hora');
    });

    it('formats in Japanese when locale is "ja"', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const result = intlFormatDistance(later, earlier, { locale: 'ja' });
      expect(result).toBe('1 時間後');
    });

    it('uses system default locale when not specified', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('numeric option', () => {
    it('uses "tomorrow" with numeric: auto (default)', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-02T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('tomorrow');
    });

    it('uses "in 1 day" with numeric: always', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-02T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { numeric: 'always' });
      expect(result).toBe('in 1 day');
    });

    it('uses "yesterday" with numeric: auto for -1 day', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-02T00:00:00Z');

      const result = intlFormatDistance(earlier, later);
      expect(result).toBe('yesterday');
    });

    it('uses "1 day ago" with numeric: always for -1 day', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-02T00:00:00Z');

      const result = intlFormatDistance(earlier, later, { numeric: 'always' });
      expect(result).toBe('1 day ago');
    });
  });

  describe('style option', () => {
    it('uses long style by default', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 2 years');
    });

    it('uses short style when specified', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { style: 'short' });
      expect(result).toBe('in 2 yr.');
    });

    it('uses narrow style when specified', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2026-01-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { style: 'narrow' });
      expect(result).toBe('in 2y');
    });
  });

  describe('edge cases', () => {
    it('handles zero difference (same instant)', () => {
      const instant = Temporal.Instant.from('2024-01-01T00:00:00Z');

      const result = intlFormatDistance(instant, instant);
      // With numeric: 'auto' (default), 0 seconds is formatted as "now"
      expect(result).toBe('now');
    });

    it('handles very small differences (< 1 second)', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00.000Z');
      const later = Temporal.Instant.from('2024-01-01T00:00:00.500Z');

      const result = intlFormatDistance(later, earlier);
      // With numeric: 'auto' (default), 0 seconds is formatted as "now"
      expect(result).toBe('now');
    });

    it('compares by instant, not wall-clock time (cross-timezone)', () => {
      const instant1 = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const instant2 = Temporal.Instant.from('2024-01-01T11:00:00Z');

      const zoned1 = instant1.toZonedDateTimeISO('America/New_York');
      const zoned2 = instant2.toZonedDateTimeISO('Asia/Tokyo');

      const result = intlFormatDistance(zoned2, zoned1);
      expect(result).toBe('in 1 hour');
    });
  });

  describe('with ZonedDateTime inputs', () => {
    it('works with both ZonedDateTime in same timezone', () => {
      const earlier = Temporal.ZonedDateTime.from('2024-01-01T10:00:00-05:00[America/New_York]');
      const later = Temporal.ZonedDateTime.from('2024-01-01T11:00:00-05:00[America/New_York]');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 1 hour');
    });

    it('works with ZonedDateTime in different timezones', () => {
      const earlier = Temporal.ZonedDateTime.from('2024-01-01T10:00:00-05:00[America/New_York]');
      const later = Temporal.ZonedDateTime.from('2024-01-01T17:00:00+01:00[Europe/Paris]');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 1 hour');
    });

    it('works with mixed Instant and ZonedDateTime', () => {
      const earlier = Temporal.Instant.from('2024-01-01T10:00:00Z');
      const later = Temporal.ZonedDateTime.from('2024-01-01T11:00:00+00:00[UTC]');

      const result = intlFormatDistance(later, earlier);
      expect(result).toBe('in 1 hour');
    });
  });

  describe('rounding behavior', () => {
    it('rounds fractional days (4d 23h rounds to 5 days when forced)', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      // 4 days and 23 hours = 4.96 days
      const later = Temporal.Instant.from('2024-01-05T23:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'day' });
      expect(result).toBe('in 5 days');
      expect(result).not.toContain('.96');
      expect(result).not.toContain('4.96');
    });

    it('rounds fractional weeks', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      // 2 weeks and 6 days = 2.86 weeks
      const later = Temporal.Instant.from('2024-01-20T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'week' });
      expect(result).toBe('in 3 weeks');
      expect(result).not.toContain('.86');
      expect(result).not.toContain('2.86');
    });

    it('rounds fractional months', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      // Approximately 2.5 months
      const later = Temporal.Instant.from('2024-03-15T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'month' });
      // Should round to either 2 or 3 months (not 2.5)
      expect(result).toMatch(/^in [23] months$/);
      expect(result).not.toContain('.5');
      expect(result).not.toContain('2.5');
    });

    it('rounds fractional years', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      // Approximately 2.5 years
      const later = Temporal.Instant.from('2026-07-01T00:00:00Z');

      const result = intlFormatDistance(later, earlier, { unit: 'year', numeric: 'always' });
      // Should round to either 2 or 3 years (not 2.5)
      expect(result).toMatch(/^in [23] years$/);
      expect(result).not.toContain('.5');
      expect(result).not.toContain('2.5');
    });

    it('rounds negative fractional days (ago)', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      // 4 days and 23 hours ago = -4.96 days
      const later = Temporal.Instant.from('2024-01-05T23:00:00Z');

      const result = intlFormatDistance(earlier, later, { unit: 'day' });
      expect(result).toBe('5 days ago');
      expect(result).not.toContain('.96');
      expect(result).not.toContain('4.96');
    });

    it('does not show decimals for any unit', () => {
      const earlier = Temporal.Instant.from('2024-01-01T00:00:00Z');
      const later = Temporal.Instant.from('2024-01-08T14:30:00Z');

      // Test all units to ensure no decimals
      const units: Intl.RelativeTimeFormatUnit[] = [
        'second',
        'minute',
        'hour',
        'day',
        'week',
        'month',
        'year'
      ];

      units.forEach((unit) => {
        const result = intlFormatDistance(later, earlier, { unit, numeric: 'always' });
        // Should not contain decimal point
        expect(result).not.toMatch(/\d+\.\d+/);
      });
    });
  });
});

describe('intlFormatDistance with PlainDate', () => {
  const today = Temporal.PlainDate.from('2026-03-10');
  const en = { locale: 'en' } as const;

  it.each([
    [{ days: 0 }, 'today'],
    [{ days: 1 }, 'tomorrow'],
    [{ days: -1 }, 'yesterday'],
    [{ days: 3 }, 'in 3 days'],
    [{ days: 14 }, 'in 2 weeks'],
    [{ months: 2 }, 'in 2 months'],
    [{ years: -2 }, '2 years ago']
  ])('describes %o as "%s"', (distance, expected) => {
    expect(intlFormatDistance(today.add(distance), today, en)).toBe(expected);
  });

  it('honours unit, numeric, and locale', () => {
    const due = today.add({ days: 14 });
    expect(intlFormatDistance(due, today, { ...en, unit: 'days' })).toBe('in 14 days');
    expect(intlFormatDistance(today, today, { ...en, numeric: 'always' })).toBe('in 0 days');
    expect(intlFormatDistance(due, today, { locale: 'es' })).toBe('dentro de 2 semanas');
  });

  it('rejects units smaller than a day', () => {
    expect(() => intlFormatDistance(today, today, { unit: 'hours' })).toThrow(RangeError);
  });

  it('rejects a PlainDate mixed with a timestamp', () => {
    const instant = Temporal.Instant.from('2026-03-10T00:00:00Z');
    // @ts-expect-error a PlainDate cannot be compared with an Instant
    expect(() => intlFormatDistance(today, instant)).toThrow(TypeError);
    // @ts-expect-error an Instant cannot be compared with a PlainDate
    expect(() => intlFormatDistance(instant, today)).toThrow(TypeError);
  });
});
