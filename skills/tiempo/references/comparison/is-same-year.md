# isSameYear

Returns `true` when both values fall in the same calendar year. Like [isSameDay](https://tiempo.gobrand.app/docs/comparison/is-same-day), each value is read in its own timezone, with Instants in UTC.

## Signature

```ts
function isSameYear(
  date1: Temporal.Instant | Temporal.ZonedDateTime,
  date2: Temporal.Instant | Temporal.ZonedDateTime
): boolean;
function isSameYear(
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

`true` if both values have the same year in their own timezones, otherwise `false`.

## Examples

### Count a New Year's Eve donation in the right tax year

```ts
import { isSameYear } from '@gobrand/tiempo';

const donation = Temporal.ZonedDateTime.from('2026-12-31T22:00:00-08:00[America/Los_Angeles]');
const taxYearStart = Temporal.ZonedDateTime.from('2026-01-01T00:00:00-08:00[America/Los_Angeles]');

isSameYear(donation, taxYearStart); // true (2026 in Los Angeles)
isSameYear(donation.toInstant(), taxYearStart.toInstant()); // false (2027 in UTC)
```

## Good to know

- PlainDates need no timezone. Mixing a PlainDate with a timestamp is a TypeScript error and throws a `TypeError`.
