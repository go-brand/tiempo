# getWeek

Returns the week number of a date. By default these are ISO 8601 weeks: they start on Monday, and week 1 is the one that contains 4 January.

## Signature

```ts
function getWeek(
  input: Temporal.Instant | Temporal.ZonedDateTime | Temporal.PlainDate,
  options?: { weekStartsOn?: DayOfWeek; firstWeekContainsDate?: 1 | 4 }
): number
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `input` | `Temporal.Instant \| Temporal.ZonedDateTime \| Temporal.PlainDate` | The date or moment to look up |
| `options.weekStartsOn` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7` | First day of the week: 1 = Monday (default) … 7 = Sunday |
| `options.firstWeekContainsDate` | `1 \| 4` | The day of January that is always in week 1. Default `4`, as in ISO 8601. |

## Returns

The week number, from 1 to 53.

## Examples

### Label a delivery week

```ts
import { getWeek } from '@gobrand/tiempo';

const delivery = Temporal.PlainDate.from('2026-05-14');

`Week ${getWeek(delivery)}`; // "Week 20"
```

### Number weeks as in the United States

Weeks start on Sunday, and week 1 is the one that contains 1 January.

```ts
import { getWeek } from '@gobrand/tiempo';

const newYear = Temporal.PlainDate.from('2027-01-01');

getWeek(newYear); // 53 (ISO: still the last week of 2026)
getWeek(newYear, { weekStartsOn: 7, firstWeekContainsDate: 1 }); // 1
```

## Good to know

- Days around New Year can belong to a week of the year before or after. To write an ISO week with its year, use Temporal's `date.yearOfWeek`, not `date.year`.
- `ZonedDateTime` inputs use their own timezone; `Instant` inputs use UTC.
- date-fns's `getISOWeek(date)` is `getWeek(date)`. Its `getWeek(date)` is `getWeek(date, { weekStartsOn: 7, firstWeekContainsDate: 1 })`.
