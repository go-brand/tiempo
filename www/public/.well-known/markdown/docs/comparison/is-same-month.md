# isSameMonth

Returns `true` when both values fall in the same month of the same year. Like [isSameDay](https://tiempo.gobrand.app/docs/comparison/is-same-day), each value is read in its own timezone, with Instants in UTC.

## Signature

```ts
function isSameMonth(
  date1: Temporal.Instant | Temporal.ZonedDateTime,
  date2: Temporal.Instant | Temporal.ZonedDateTime
): boolean;
function isSameMonth(
  date1: Temporal.PlainDate,
  date2: Temporal.PlainDate
): boolean;
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `date1` | `Instant \| ZonedDateTime`, or `PlainDate` | The first value |
| `date2` | Same kind as `date1` | The second value |

## Returns

`true` if both values have the same year and month in their own timezones, otherwise `false`.

## Examples

### Put a payment on the right monthly statement

```ts
import { isSameMonth } from '@gobrand/tiempo';

const payment = Temporal.ZonedDateTime.from('2026-01-31T20:00:00-05:00[America/New_York]');
const statementStart = Temporal.ZonedDateTime.from('2026-01-01T00:00:00-05:00[America/New_York]');

isSameMonth(payment, statementStart); // true (both January in New York)
isSameMonth(payment.toInstant(), statementStart.toInstant()); // false (the payment is February 1 in UTC)
```

## Good to know

- PlainDates need no timezone. Mixing a PlainDate with a timestamp is a TypeScript error and throws a `TypeError`.
