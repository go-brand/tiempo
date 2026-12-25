import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDuration } from '../formatDuration';
import { intlFormatDistance } from '../intlFormatDistance';
import { cachedIntl } from './cachedIntl';
import { Temporal } from './temporal';

const zoned = Temporal.ZonedDateTime.from('2026-03-10T15:30:00[Europe/Madrid]');

afterEach(() => vi.restoreAllMocks());

describe('formatter reuse', () => {
  it.each([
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
