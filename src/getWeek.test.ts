import { describe, expect, it } from 'vitest';
import { Temporal } from './shared/temporal';
import { getWeek } from './getWeek';

const days = Array.from({ length: 366 * 12 }, (_, index) =>
  Temporal.PlainDate.from('2000-01-01').add({ days: index })
);
const unitedStates = { weekStartsOn: 7, firstWeekContainsDate: 1 } as const;

describe('getWeek', () => {
  it('matches the ISO week Temporal reports, over 12 years', () => {
    expect(days.filter((day) => getWeek(day) !== day.weekOfYear)).toEqual([]);
  });

  it('starts week 1 with the week that contains 1 January, and counts up from there', () => {
    for (const weekStartsOn of [1, 2, 3, 4, 5, 6, 7] as const) {
      const options = { weekStartsOn, firstWeekContainsDate: 1 } as const;
      let previous = getWeek(days[0]!, options);
      for (const day of days.slice(1)) {
        const week = getWeek(day, options);
        const containsNewYear =
          day.year !== day.add({ days: 6 }).year || (day.month === 1 && day.day === 1);
        const expected =
          day.dayOfWeek !== weekStartsOn ? previous : containsNewYear ? 1 : previous + 1;
        expect(week, `${day} with weeks from day ${weekStartsOn}`).toBe(expected);
        previous = week;
      }
    }
  });

  it('reads an Instant in UTC and a ZonedDateTime in its own timezone', () => {
    const instant = Temporal.Instant.from('2026-05-11T02:00:00Z');
    expect(getWeek(instant)).toBe(20);
    expect(getWeek(instant.toZonedDateTimeISO('America/New_York'))).toBe(19);
  });

  it('numbers a date in another calendar like the same ISO day', () => {
    const date = Temporal.PlainDate.from('2026-05-14');
    expect(getWeek(date.withCalendar('hebrew'))).toBe(getWeek(date));
  });

  it('rejects options it would otherwise misread', () => {
    const date = Temporal.PlainDate.from('2026-05-14');
    // @ts-expect-error date-fns numbers Sunday 0; Temporal numbers it 7
    expect(() => getWeek(date, { weekStartsOn: 0 })).toThrow(RangeError);
    // @ts-expect-error only 1 and 4 are in use
    expect(() => getWeek(date, { firstWeekContainsDate: 0 })).toThrow(RangeError);
    expect(getWeek(Temporal.PlainDate.from('2027-01-01'), unitedStates)).toBe(1);
  });
});
