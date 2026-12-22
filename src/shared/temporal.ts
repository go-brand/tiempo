import { Temporal } from 'temporal-polyfill/full';

/**
 * The runtime's built-in `Temporal`, or a polyfill where there is none. Import it from here to
 * create values without adding a polyfill to your own dependencies.
 */
export { Temporal };

/**
 * @internal
 * Implementation-agnostic type guards. The Temporal spec requires every
 * implementation to set `Symbol.toStringTag`, so these work regardless of which
 * implementation produced the object.
 */
function brand(value: unknown): string | undefined {
  return typeof value === 'object' && value !== null
    ? (value as { [Symbol.toStringTag]?: string })[Symbol.toStringTag]
    : undefined;
}

export function isInstant(value: unknown): value is Temporal.Instant {
  return brand(value) === 'Temporal.Instant';
}

export function isZonedDateTime(value: unknown): value is Temporal.ZonedDateTime {
  return brand(value) === 'Temporal.ZonedDateTime';
}

export function isPlainDate(value: unknown): value is Temporal.PlainDate {
  return brand(value) === 'Temporal.PlainDate';
}

export function isPlainTime(value: unknown): value is Temporal.PlainTime {
  return brand(value) === 'Temporal.PlainTime';
}

export function isDuration(value: unknown): value is Temporal.Duration {
  return brand(value) === 'Temporal.Duration';
}
