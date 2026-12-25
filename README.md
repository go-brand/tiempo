<div align="center">

<a href="https://tiempo.gobrand.app"><img src="https://raw.githubusercontent.com/go-brand/tiempo/main/tiempo_banner.png" alt="tiempo: date-fns-style functions for the Temporal API" width="100%"></a>

# tiempo

**date-fns-style functions for the [Temporal API](https://tc39.es/proposal-temporal/docs/).**<br>
Convert timezones, do date math that survives daylight saving time, format, parse, and count business days, in TypeScript.

[![npm version](https://img.shields.io/npm/v/@gobrand/tiempo.svg)](https://www.npmjs.com/package/@gobrand/tiempo)
[![CI](https://github.com/go-brand/tiempo/actions/workflows/ci.yml/badge.svg)](https://github.com/go-brand/tiempo/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

👉 **[Documentation](https://tiempo.gobrand.app)** · [Guides](https://tiempo.gobrand.app/guides) · [date-fns mapping](https://tiempo.gobrand.app/docs/date-fns) · [llms.txt](https://tiempo.gobrand.app/llms.txt)

<sub>Built and maintained by the team behind <a href="https://post.fast?ref=tiempo"><b>Postfast</b></a>.</sub>

</div>

## Why tiempo

- **IANA timezone support** — Named timezone rules and DST handling through Temporal
- **DST-aware math** — `addDays(1)` means tomorrow, even across 23- and 25-hour clock changes
- **Built-in `Temporal` first** — Uses your runtime's own `Temporal` when it has one, and a small polyfill when it doesn't. `format` alone adds 2 kB gzipped to a browser bundle
- **Zero-bundle localization** — `format`, `intlFormatDistance`, and `formatDuration` use standard `Intl` (`DateTimeFormat`, `RelativeTimeFormat`, `DurationFormat`) with no locale files to ship
- **Type-safe domains** — Full TypeScript; mixing `PlainDate`, `PlainTime`, and timestamps fails at compile time and throws a `TypeError`
- **Familiar API** — 100+ date-fns-style functions with matching names and argument order ([mapping](https://tiempo.gobrand.app/docs/date-fns))
- **Tested on both runtimes** — Full test suite runs against the polyfill and native Node.js 26+ `Temporal` on every commit

## Quick start

```typescript
import { toZonedTime, addDays, format, toIso } from '@gobrand/tiempo';

// Backend sends UTC: Saturday 3:00 AM in New York
const utc = "2026-03-07T08:00:00Z";

// Convert to the user's timezone and add a day across the DST change
const userTime = toZonedTime(utc, "America/New_York");
const tomorrow = addDays(userTime, 1);
format(tomorrow, "EEEE 'at' h:mm a"); // "Sunday at 3:00 AM"

// Send back to the backend as an ISO 8601 string
toIso(tomorrow); // "2026-03-08T07:00:00Z" (23 hours later; clocks moved forward)
```

## Install

```bash
pnpm add @gobrand/tiempo
```

Also works with `bun add @gobrand/tiempo`, `npm install @gobrand/tiempo`, or Deno from [JSR](https://jsr.io/@gobrand/tiempo) (`deno add jsr:@gobrand/tiempo`).

Works out of the box on Node.js 22+ and all modern browsers. tiempo uses the built-in `Temporal` where there is one, and [`temporal-polyfill`](https://github.com/fullcalendar/temporal-polyfill) everywhere else. Import `Temporal` from tiempo to create values on any runtime:

```typescript
import { Temporal, addDays } from '@gobrand/tiempo';

addDays(Temporal.PlainDate.from('2026-03-15'), 1); // 2026-03-16
```

Upgrading from version 3? See [what changed in tiempo 4](https://tiempo.gobrand.app/blog/tiempo-4).

### Native entry (`@gobrand/tiempo/native`)

If every runtime you target has built-in `Temporal`, import from `@gobrand/tiempo/native` and no polyfill reaches your bundle: `0.5 kB` gzipped for `addDays` + `toInstant`, `2.1 kB` for `format`, and `9.9 kB` for the full library:

```typescript
import { toZonedTime, addDays, format } from '@gobrand/tiempo/native';
```

## Coming from date-fns

Most names and argument orders are the same. What changes is that every value says what it is:

| date-fns | tiempo |
|---|---|
| `addDays(new Date(), 1)` | `addDays(now('Europe/Madrid'), 1)` |
| `parseISO(str)` | `toZonedTime(str, timezone)` or `toPlainDate(str)` |
| `format(date, 'yyyy-MM-dd')` | `format(value, 'yyyy-MM-dd')` |
| `differenceInDays(later, earlier)` | `differenceInDays(later, earlier)` |
| `formatInTimeZone(date, tz, fmt)` (date-fns-tz) | `format(instant, fmt, { timeZone: tz })` |

The full mapping is at [tiempo.gobrand.app/docs/date-fns](https://tiempo.gobrand.app/docs/date-fns).

## Docs

**[tiempo.gobrand.app](https://tiempo.gobrand.app)** — Full API reference, examples, and guides.

Guides:

- [Replace JavaScript Date with Temporal](https://tiempo.gobrand.app/guides/replace-date-with-temporal)
- [Choose a JavaScript date library](https://tiempo.gobrand.app/guides/choose-a-date-library)
- [Convert UTC to a user's timezone](https://tiempo.gobrand.app/guides/convert-utc-to-timezone)
- [Add days across daylight saving time](https://tiempo.gobrand.app/guides/dst-safe-date-math)
- [Start and end of day in a timezone](https://tiempo.gobrand.app/guides/start-and-end-of-day)
- [Store dates in a database](https://tiempo.gobrand.app/guides/store-dates-in-a-database)
- [Use Temporal in Next.js, tRPC, Zod, Prisma, and Drizzle](https://tiempo.gobrand.app/guides/temporal-in-fullstack-typescript)
- [Count business days with holidays](https://tiempo.gobrand.app/guides/business-days-with-holidays)

For coding agents: [llms.txt](https://tiempo.gobrand.app/llms.txt), or install the Agent Skill with `npx skills add go-brand/tiempo`.

## Sponsors

tiempo is free and MIT licensed, kept that way by these products:

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://post.fast?ref=tiempo"><img src="https://post.fast/og-image.png" alt="Postfast: modern social media management" width="260"></a><br>
      <a href="https://post.fast?ref=tiempo"><b>Postfast</b></a><br>
      <sub>Schedule social media posts from Claude, ChatGPT and Codex.</sub>
    </td>
    <td align="center" width="33%">
      <a href="https://usesupportbox.com?ref=tiempo"><img src="https://usesupportbox.com/og.png" alt="Supportbox: one support inbox for all your products" width="260"></a><br>
      <a href="https://usesupportbox.com?ref=tiempo"><b>Supportbox</b></a><br>
      <sub>One support inbox for all your products.</sub>
    </td>
    <td align="center" width="33%">
      <a href="https://maccimo.com?ref=tiempo"><img src="https://maccimo.com/og/home.png" alt="Maccimo: the best apps for your Mac" width="260"></a><br>
      <a href="https://maccimo.com?ref=tiempo"><b>Maccimo</b></a><br>
      <sub>Fast, private, native Mac apps built for Apple Silicon.</sub>
    </td>
  </tr>
</table>

## License

MIT © [Ruben Costa](https://x.com/PonziChad) / [Postfast](https://post.fast?ref=tiempo)
