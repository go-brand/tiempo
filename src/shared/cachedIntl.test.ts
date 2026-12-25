import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDuration } from '../formatDuration';
import { intlFormatDistance } from '../intlFormatDistance';
import { simpleFormat } from '../simpleFormat';
import { cachedIntl } from './cachedIntl';
import { Temporal } from './temporal';

const zoned = Temporal.ZonedDateTime.from('2026-03-10T15:30:00[Europe/Madrid]');

afterEach(() => vi.restoreAllMocks());

describe('formatter reuse', () => {
  it.each([
    [
      'simpleFormat',
      'DateTimeFormat',
      (locale: string) => simpleFormat(zoned, { date: 'full', locale })
    ],
    [
      'intlFormatDistance',
      'RelativeTimeFormat',
      (locale: string) => intlFormatDistance(zoned.add({ hours: 2 }), zoned, { locale })
    ],
    [
      'formatDuration',
      'DurationFormat',
      (locale: string) => formatDuration({ hours: 2 }, { locale })
    ]
  ])('%s builds one Intl.%s for repeated calls', (_, name, call) => {
    const intl = Intl as unknown as Record<string, new (...args: unknown[]) => object>;
    const Original = intl[name];
    if (Original === undefined) return;
    const build = vi.spyOn(intl, name).mockImplementation(function (...args: unknown[]) {
      return new Original(...args);
    });

    for (let i = 0; i < 20; i++) call('nl-BE');

    expect(build.mock.calls.filter(([locale]) => locale === 'nl-BE')).toHaveLength(1);
  });

  it('keeps at most 50 formatters', () => {
    const build = vi.fn((locale: string | string[] | undefined, _options: object) => ({ locale }));
    const cached = cachedIntl(build);

    for (let i = 0; i < 51; i++) cached(`x-${i}`, {});
    cached('x-50', {});
    expect(build).toHaveBeenCalledTimes(51);
    cached('x-0', {});
    expect(build).toHaveBeenCalledTimes(52);
  });
});

describe('simpleFormat', () => {
  it.each([
    ['en-US', 'Mar 10, 2026', '15:30'],
    ['es-ES', '10 mar 2026', '15:30'],
    ['ja-JP', '2026年3月10日', '15:30'],
    ['zh-CN', '2026年3月10日', '15:30']
  ])('writes the same text on every runtime in %s', (locale, date, time) => {
    expect(simpleFormat(zoned, { date: 'full', locale })).toBe(date);
    expect(simpleFormat(zoned, { time: '24h', locale })).toBe(time);
  });
});
