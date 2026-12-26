import { describe, it, expect } from 'vitest';
import { Temporal } from './shared/temporal';
import { today } from './today';

describe('today', () => {
  it('returns today in specified timezone', () => {
    const result = today('Europe/Madrid');
    const expected = Temporal.Now.zonedDateTimeISO('Europe/Madrid').toPlainDate();

    expect(result.year).toBe(expected.year);
    expect(result.month).toBe(expected.month);
    expect(result.day).toBe(expected.day);
  });

  it('returns today in UTC', () => {
    const result = today('UTC');
    const expected = Temporal.Now.zonedDateTimeISO('UTC').toPlainDate();

    expect(result.year).toBe(expected.year);
    expect(result.month).toBe(expected.month);
    expect(result.day).toBe(expected.day);
  });
});
