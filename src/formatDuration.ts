import { cachedIntl } from './shared/cachedIntl';
import { Temporal, isDuration } from './shared/temporal';

/** Unit names accepted by `formatDuration`'s `format` option. */
export type DurationUnit =
  | 'years'
  | 'months'
  | 'weeks'
  | 'days'
  | 'hours'
  | 'minutes'
  | 'seconds'
  | 'milliseconds'
  | 'microseconds'
  | 'nanoseconds';

/** Options for `formatDuration`. */
export interface FormatDurationOptions {
  /** Locale for unit names and list separators. @default 'en-US' */
  locale?: string | string[];
  /** Output width. @default 'long' */
  style?: 'long' | 'short' | 'narrow' | 'digital';
  /** Subset of units to include. Omitted units are not shown. */
  format?: DurationUnit[];
  /** Include zero-valued units listed in `format` (or present on a plain object). @default false */
  zero?: boolean;
}

const ALL_UNITS: readonly DurationUnit[] = [
  'years',
  'months',
  'weeks',
  'days',
  'hours',
  'minutes',
  'seconds',
  'milliseconds',
  'microseconds',
  'nanoseconds'
];

const SUBSECOND_UNITS: readonly DurationUnit[] = ['milliseconds', 'microseconds', 'nanoseconds'];

interface DurationFormatInstance {
  format(duration: Temporal.DurationLike): string;
}

type DurationFormatConstructor = new (
  locales?: string | string[],
  options?: Record<string, string | undefined>
) => DurationFormatInstance;

// SAFETY: only adds a member that may be missing, and every use checks for it first.
const intl = Intl as unknown as { DurationFormat?: DurationFormatConstructor };

const durationFormat = cachedIntl(
  (locale, options: Record<string, string | undefined>) => new intl.DurationFormat!(locale, options)
);

/**
 * Formats a `Temporal.Duration` or duration-like object as a localized, human-readable string
 * using `Intl.DurationFormat` with zero locale bundles.
 *
 * Pairs naturally with `intervalToDuration` to format exact elapsed spans.
 *
 * @param duration - A `Temporal.Duration` or plain duration object (e.g. `{ hours: 2, minutes: 30 }`)
 * @param options - Optional locale, style, unit filter, and zero-display control
 * @returns The formatted duration string
 *
 * @example
 * ```ts
 * formatDuration({ hours: 2, minutes: 30 }); // "2 hours, 30 minutes"
 * formatDuration({ hours: 2, minutes: 30 }, { style: 'short' }); // "2 hr, 30 min"
 * formatDuration({ hours: 2, minutes: 30 }, { locale: 'es-ES' }); // "2 horas y 30 minutos"
 * formatDuration({ hours: 1, minutes: 5, seconds: 9 }, { style: 'digital' }); // "1:05:09"
 * ```
 *
 * @example
 * ```ts
 * // Format an interval breakdown
 * const duration = intervalToDuration({
 *   start: Temporal.PlainDate.from('2025-01-15'),
 *   end: Temporal.PlainDate.from('2026-04-20')
 * });
 * formatDuration(duration); // "1 year, 3 months, 5 days"
 * formatDuration(duration, { format: ['years', 'months'] }); // "1 year, 3 months"
 * ```
 */
export function formatDuration(
  duration: Temporal.Duration | Temporal.DurationLike,
  options: FormatDurationOptions = {}
): string {
  const { locale = 'en-US', style = 'long', format: units, zero = false } = options;

  // Validate and bridge native/polyfill Temporal.Duration instances cleanly.
  const normalized = Temporal.Duration.from(isDuration(duration) ? duration.toString() : duration);

  const selectedUnits: readonly DurationUnit[] =
    units ??
    (typeof duration === 'string' || isDuration(duration)
      ? ALL_UNITS
      : ALL_UNITS.filter((unit) => duration[unit] !== undefined));

  const record: Partial<Record<DurationUnit, number>> = {};
  const intlOptions: Record<string, string | undefined> = { style };

  for (const unit of selectedUnits) {
    const value = normalized[unit];
    if (value !== 0 || zero || style === 'digital') {
      record[unit] = value;
      if (zero && !(style === 'digital' && SUBSECOND_UNITS.includes(unit))) {
        intlOptions[`${unit}Display`] = 'always';
      }
    }
  }

  if (Object.keys(record).length === 0) return '';

  if (typeof intl.DurationFormat === 'function') {
    return durationFormat(locale, intlOptions).format(record);
  }
  return fallbackFormatDuration(record, locale, style, zero);
}

const SINGULAR_UNIT: Record<DurationUnit, string> = {
  years: 'year',
  months: 'month',
  weeks: 'week',
  days: 'day',
  hours: 'hour',
  minutes: 'minute',
  seconds: 'second',
  milliseconds: 'millisecond',
  microseconds: 'microsecond',
  nanoseconds: 'nanosecond'
};

const CLOCK_UNITS: readonly DurationUnit[] = ['hours', 'minutes', 'seconds', ...SUBSECOND_UNITS];

function fallbackFormatDuration(
  record: Partial<Record<DurationUnit, number>>,
  locale: string | string[],
  style: 'long' | 'short' | 'narrow' | 'digital',
  zero: boolean
): string {
  const digital = style === 'digital';
  const unitStyle = digital ? 'short' : style;
  const units = (Object.entries(record) as [DurationUnit, number][]).filter(
    ([unit, value]) => !digital || (!CLOCK_UNITS.includes(unit) && (value !== 0 || zero))
  );

  const parts = units.map(([unit, value], index) =>
    new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: SINGULAR_UNIT[unit],
      unitDisplay: unitStyle
    }).format(index > 0 ? Math.abs(value) : value)
  );
  if (digital) {
    const negative = Object.values(record).some((value) => value < 0);
    parts.push(`${negative && parts.length === 0 ? '-' : ''}${clock(record, locale)}`);
  }

  return new Intl.ListFormat(locale, { style: unitStyle, type: 'unit' }).format(parts);
}

/** "2:03:04.5" without a sign. Fractions of a second carry over into the seconds. */
function clock(record: Partial<Record<DurationUnit, number>>, locale: string | string[]): string {
  const amount = (unit: DurationUnit) => BigInt(Math.abs(record[unit] ?? 0));
  const nanoseconds =
    amount('seconds') * 1_000_000_000n +
    amount('milliseconds') * 1_000_000n +
    amount('microseconds') * 1_000n +
    amount('nanoseconds');
  const fraction = (nanoseconds % 1_000_000_000n).toString().padStart(9, '0');
  // SAFETY: NumberFormat reads decimal strings exactly; this string is digits, a dot, and digits.
  const seconds = `${nanoseconds / 1_000_000_000n}.${fraction}` as `${number}`;

  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const padded = new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumIntegerDigits: 2,
    maximumFractionDigits: 9
  });
  return [
    plain.format(amount('hours')),
    padded.format(amount('minutes')),
    padded.format(seconds)
  ].join(':');
}
