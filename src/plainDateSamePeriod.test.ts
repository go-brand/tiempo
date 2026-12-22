import { describe, expect, it } from 'vitest';
import { Temporal } from './shared/temporal';
import { isSameDay, isSameMonth, isSameQuarter, isSameWeek, isSameYear } from './index';

const checks = { isSameDay, isSameWeek, isSameMonth, isSameQuarter, isSameYear };
const start = Temporal.PlainDate.from('2024-12-20');
const dates = Array.from({ length: 60 }, (_, index) => start.add({ days: index * 3 }));

describe.each(Object.entries(checks))('%s with PlainDates', (_, check) => {
  it('agrees with the same dates as UTC timestamps', () => {
    for (const a of dates) {
      for (const b of dates) {
        expect(check(a, b), `${a} and ${b}`).toBe(
          check(a.toZonedDateTime('UTC'), b.toZonedDateTime('UTC'))
        );
      }
    }
  });

  it('rejects a PlainDate mixed with a timestamp', () => {
    const timestamp = Temporal.Instant.from('2024-12-20T00:00:00Z');
    // @ts-expect-error a date has no moment to compare with
    expect(() => check(start, timestamp)).toThrow(TypeError);
    // @ts-expect-error a date has no moment to compare with
    expect(() => check(timestamp.toZonedDateTimeISO('UTC'), start)).toThrow(TypeError);
  });
});

it('isSameWeek honours weekStartsOn for PlainDates', () => {
  const saturday = Temporal.PlainDate.from('2025-01-25');
  const sunday = saturday.add({ days: 1 });
  expect(isSameWeek(saturday, sunday)).toBe(true);
  expect(isSameWeek(saturday, sunday, { weekStartsOn: 7 })).toBe(false);
});
