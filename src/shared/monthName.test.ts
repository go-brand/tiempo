import { describe, expect, it } from 'vitest';
import { format } from '../format';
import { formatPlainDate } from '../formatPlainDate';
import { parse } from '../parse';
import { Temporal } from './temporal';

const date = Temporal.PlainDate.from('2026-03-05');

describe('month names beside a day', () => {
  it.each([
    ['ru', '5 марта 2026'],
    ['uk', '5 березня 2026'],
    ['pl', '5 marca 2026'],
    ['cs', '5 března 2026'],
    ['sk', '5 marca 2026'],
    ['hr', '5 ožujka 2026'],
    ['lt', '5 kovo 2026'],
    ['fi', '5 maaliskuuta 2026'],
    ['en-US', '5 March 2026'],
    ['es-ES', '5 marzo 2026']
  ])('are inflected in %s', (locale, expected) => {
    expect(formatPlainDate(date, 'd MMMM yyyy', { locale })).toBe(expected);
    expect(format(date.toZonedDateTime('UTC'), 'd MMMM yyyy', { locale })).toBe(expected);
  });

  it('keep the standalone form without a day, even when quoted text has a "d"', () => {
    expect(format(date, 'MMMM yyyy', { locale: 'ru' })).toBe('март 2026');
    expect(format(date, "MMMM 'd' yyyy", { locale: 'ru' })).toBe('март d 2026');
  });

  it('inflect short names, but do not gain a period', () => {
    expect(format(date.with({ month: 5 }), 'd MMM', { locale: 'ru' })).toBe('5 мая');
    expect(format(date.with({ month: 4 }), 'd MMM', { locale: 'de' })).toBe('5 Apr');
  });

  it('ignore Intl answers that are a number or a phrase', () => {
    expect(format(date, 'd MMM', { locale: 'cs' })).toBe('5 bře');
    expect(format(date, 'd MMMM', { locale: 'zh' })).toBe('5 三月');
    expect(format(date, "d 'de' MMMM", { locale: 'ca' })).toBe('5 de març');
  });

  it('are names in Japanese, not bare numbers', () => {
    expect(format(date, 'yyyy年MMMMd日', { locale: 'ja' })).toBe('2026年3月5日');
  });
});

describe('parse', () => {
  it.each(['ru', 'uk', 'pl', 'cs', 'hr', 'lt', 'fi', 'ca', 'ja', 'zh', 'de'])(
    'reads every month format writes in %s',
    (locale) => {
      for (const pattern of ['d MMMM yyyy', 'd MMM yyyy']) {
        for (let month = 1; month <= 12; month++) {
          const value = date.with({ month });
          const text = format(value, pattern, { locale });
          expect(parse(text, pattern, { locale }).toString()).toBe(value.toString());
        }
      }
    }
  );

  it('still reads the standalone form beside a day', () => {
    expect(parse('5 март 2026', 'd MMMM yyyy', { locale: 'ru' }).toString()).toBe('2026-03-05');
  });
});
