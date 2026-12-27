# eachHourOfInterval

Returns the start of every hour from the hour containing `start` to the hour containing `end`.

## Signature

```ts
function eachHourOfInterval(interval: {
  start: Temporal.Instant | Temporal.ZonedDateTime;
  end: Temporal.Instant | Temporal.ZonedDateTime;
}): Temporal.ZonedDateTime[]
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `interval.start` | `Instant \| ZonedDateTime` | Start of the range |
| `interval.end` | `Instant \| ZonedDateTime` | End of the range, included |

## Returns

A `ZonedDateTime[]` in the timezone of `start` (UTC for an Instant). A reversed range gives `[]`.

## Examples

### Hourly slots for a booking calendar

```ts
import { eachHourOfInterval } from '@gobrand/tiempo';

const hours = eachHourOfInterval({
  start: Temporal.ZonedDateTime.from('2026-06-15T09:30:00-07:00[America/Los_Angeles]'),
  end: Temporal.ZonedDateTime.from('2026-06-15T12:15:00-07:00[America/Los_Angeles]'),
});

hours.map((hour) => hour.toPlainTime().toString()); // ['09:00:00', '10:00:00', '11:00:00', '12:00:00']
```

### The nights the clocks change

```ts
import { eachHourOfInterval } from '@gobrand/tiempo';

const springForward = eachHourOfInterval({
  start: Temporal.ZonedDateTime.from('2026-03-08T00:00:00-05:00[America/New_York]'),
  end: Temporal.ZonedDateTime.from('2026-03-08T04:00:00-04:00[America/New_York]'),
});
springForward.map(String); // ['2026-03-08T00:00:00-05:00[America/New_York]', '2026-03-08T01:00:00-05:00[America/New_York]', '2026-03-08T03:00:00-04:00[America/New_York]', '2026-03-08T04:00:00-04:00[America/New_York]']

const fallBack = eachHourOfInterval({
  start: Temporal.ZonedDateTime.from('2026-11-01T00:00:00-04:00[America/New_York]'),
  end: Temporal.ZonedDateTime.from('2026-11-01T02:00:00-05:00[America/New_York]'),
});
fallBack.map(String); // ['2026-11-01T00:00:00-04:00[America/New_York]', '2026-11-01T01:00:00-04:00[America/New_York]', '2026-11-01T01:00:00-05:00[America/New_York]', '2026-11-01T02:00:00-05:00[America/New_York]']
```

## Good to know

- The whole list is built at once. If people choose the range, set your own longest range before calling.
- Entries follow the local clock. In a zone with a 30-minute DST shift, such as Australia/Lord_Howe, the partial hour starts at the transition (for example 02:30) and later entries return to :00.
