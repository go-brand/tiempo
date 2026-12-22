# tiempo 4: built-in Temporal, smaller bundles, and week numbers

tiempo 4 uses the `Temporal` built into your runtime when it has one, and a smaller polyfill when it doesn't. For most projects, upgrading means changing one import.

```bash
pnpm add @gobrand/tiempo@4
```

## Upgrade from version 3

**1. Import `Temporal` from tiempo.** If your code imports it from `@js-temporal/polyfill`, change the import and remove that package:

```ts
import { Temporal, addDays } from '@gobrand/tiempo';

addDays(Temporal.PlainDate.from('2026-12-22'), 1).toString(); // "2026-12-23"
```

If you keep the old package, its values still work in tiempo when your code runs, but TypeScript reports a type error, because its types differ from the standard ones.

**2. Don't mix dates and timestamps in `isSameQuarter`.** Passing a `PlainDate` with an `Instant` or `ZonedDateTime` was already a TypeScript error. It now also throws a `TypeError`, like the rest of tiempo.

**3. If you use other calendars, check two things.** They come from the current Temporal standard:

- `islamic` and `islamic-rgsa` are no longer accepted. Use `islamic-umalqura`, `islamic-civil`, or `islamic-tbla`.
- `era` codes changed. For the Gregorian calendar, `date.era` is now `ce` instead of `gregory`, and calendars such as `hebrew` and `buddhist` now have one.

In return, the `chinese`, `dangi`, `coptic`, and `ethiopic` calendars now work. In version 3 they threw an error on current Node.js releases.

If you only use the default ISO calendar, function names, arguments, and results are the same.

## The built-in Temporal comes first

On Node.js 26 and recent browsers, tiempo now creates and returns the runtime's own `Temporal` values. On older runtimes it uses [`temporal-polyfill`](https://github.com/fullcalendar/temporal-polyfill) instead of `@js-temporal/polyfill`.

Its types also match the `Temporal` types built into TypeScript 6 and later. In version 3, passing a value from the global `Temporal` to tiempo was a type error.

## Smaller browser bundles

The new polyfill is less than half the size, and bundlers can leave it out when nothing needs it. Measured with esbuild, gzipped:

| Import | tiempo 3 | tiempo 4 |
|---|---|---|
| `format` | 48.9 kB | 2.0 kB |
| `addDays` and `toInstant` | 47.5 kB | 23.7 kB |
| all of tiempo | 56.3 kB | 32.7 kB |

`format` works on values you already have, so it no longer brings the polyfill along. `toInstant` creates one, so it does.

## New

- **[getWeek](https://tiempo.gobrand.app/docs/utilities/get-week)** returns the week number: ISO weeks by default, or the numbering used in the United States.
- **Plain dates in more places.** [isSameDay](https://tiempo.gobrand.app/docs/comparison/is-same-day), [isSameWeek](https://tiempo.gobrand.app/docs/comparison/is-same-week), [isSameMonth](https://tiempo.gobrand.app/docs/comparison/is-same-month), and [isSameYear](https://tiempo.gobrand.app/docs/comparison/is-same-year) accept two `PlainDate`s, with no timezone involved.

```ts
import { getWeek, isSameWeek } from '@gobrand/tiempo';

const monday = Temporal.PlainDate.from('2026-12-21');
const sunday = Temporal.PlainDate.from('2026-12-27');

getWeek(monday); // 52
isSameWeek(monday, sunday); // true
```
