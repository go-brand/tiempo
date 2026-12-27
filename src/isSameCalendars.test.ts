import { describe, expect, it } from 'vitest';
import { Temporal } from './shared/temporal';
import { isSameDay } from './isSameDay';
import { isSameHour } from './isSameHour';
import { isSameMicrosecond } from './isSameMicrosecond';
import { isSameMillisecond } from './isSameMillisecond';
import { isSameMinute } from './isSameMinute';
import { isSameMonth } from './isSameMonth';
import { isSameNanosecond } from './isSameNanosecond';
import { isSameQuarter } from './isSameQuarter';
import { isSameSecond } from './isSameSecond';
import { isSameWeek } from './isSameWeek';
import { isSameYear } from './isSameYear';

const checks = {
  isSameYear,
  isSameQuarter,
  isSameMonth,
  isSameWeek,
  isSameDay,
  isSameHour,
  isSameMinute,
  isSameSecond,
  isSameMillisecond,
  isSameMicrosecond,
  isSameNanosecond
};
const calendars = ['buddhist', 'hebrew', 'japanese', 'gregory'];
const moments = [
  '2025-01-20T15:30:45.123456789[UTC]',
  '2025-01-20T15:30:45.123456788[UTC]',
  '2025-01-01T00:00:00[UTC]',
  '2025-09-30T23:59:59[UTC]',
  '2024-12-31T23:59:59[UTC]',
  '1482-01-20T15:30:45.123456789[UTC]'
].map((text) => Temporal.ZonedDateTime.from(text));

describe.each(Object.entries(checks))('%s', (_name, check) => {
  it.each(calendars)('gives the ISO answer when one value is in the %s calendar', (calendar) => {
    for (const a of moments) {
      for (const b of moments) {
        expect(check(a, b.withCalendar(calendar))).toBe(check(a, b));
        expect(check(a.withCalendar(calendar), b)).toBe(check(a, b));
      }
    }
  });
});
