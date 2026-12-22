# isSameDay

Returns `true` when both values fall on the same calendar day. Each value is read in its own timezone, with Instants in UTC, so convert both to the viewer's timezone when that is the day you mean.

## Signature

```ts
function isSameDay(
  date1: Temporal.Instant | Temporal.ZonedDateTime,
  date2: Temporal.Instant | Temporal.ZonedDateTime
): boolean;
function isSameDay(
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

`true` if both values have the same year, month, and day in their own timezones, otherwise `false`.

## Examples

### Group orders by day for a customer in Tokyo

Two orders placed two hours apart share a day in UTC but not in Tokyo.

```ts
import { isSameDay, toZonedTime } from '@gobrand/tiempo';

const firstOrder = Temporal.Instant.from('2026-03-10T14:00:00Z');
const secondOrder = Temporal.Instant.from('2026-03-10T16:00:00Z');

isSameDay(firstOrder, secondOrder); // true (both March 10 in UTC)
isSameDay(toZonedTime(firstOrder, 'Asia/Tokyo'), toZonedTime(secondOrder, 'Asia/Tokyo')); // false (23:00 on March 10, then 01:00 on March 11)
```

### Compare a call booked in New York with the agent's calendar in Tokyo

```ts
import { isSameDay, toZonedTime } from '@gobrand/tiempo';

const customer = Temporal.ZonedDateTime.from('2026-03-10T21:00:00-04:00[America/New_York]');
const agent = Temporal.ZonedDateTime.from('2026-03-11T10:00:00+09:00[Asia/Tokyo]');

isSameDay(customer, agent); // false (same instant, but March 10 in New York and March 11 in Tokyo)
isSameDay(customer, toZonedTime(agent, 'America/New_York')); // true
```

## Good to know

- PlainDates need no timezone. Mixing a PlainDate with a timestamp is a TypeScript error and throws a `TypeError`.
- To check against the current day, use [isToday](https://tiempo.gobrand.app/docs/comparison/is-today), which takes the timezone as an argument.
