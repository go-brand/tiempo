# Installation

## Install

```package-install
@gobrand/tiempo
```

tiempo runs on Node.js 22+ and in modern browsers. TypeScript is optional; if you use it, 5.0 or later gives you full type inference and timezone autocomplete.

## Where `Temporal` comes from

tiempo uses your runtime's built-in `Temporal` when there is one (Node.js 26+, recent browsers). Everywhere else it uses [`temporal-polyfill`](https://github.com/fullcalendar/temporal-polyfill), which installs with it.

To create values yourself, import `Temporal` from tiempo. You get the same one tiempo uses, on every runtime:

```ts
import { Temporal, addDays } from '@gobrand/tiempo';

addDays(Temporal.PlainDate.from('2026-03-15'), 1).toString(); // "2026-03-16"
```

The examples in these docs use `Temporal` without importing it. Values from the built-in `Temporal`, from tiempo, and from another polyfill all work, and you can mix them.

In TypeScript, tiempo's types match the `Temporal` types built into TypeScript 6 and later (`"lib": ["esnext"]`).

## Native entry (`@gobrand/tiempo/native`)

If every runtime you target has built-in `Temporal`, import from `@gobrand/tiempo/native` and no polyfill reaches your bundle: `0.5 kB` gzipped for `addDays` + `toInstant`, `2.1 kB` for `format`, and `9.6 kB` for the full library.

```ts
import { toZonedTime, addDays, format } from '@gobrand/tiempo/native';
```

Every function and TypeScript type is identical. Importing it on a runtime without `globalThis.Temporal` throws a `TypeError` immediately.

With the default entry, browser bundles include the polyfill (about 23 kB gzipped) only when you import something that creates `Temporal` values, such as `toZonedTime` or `now`. The full library with the polyfill is 33 kB.

## First conversion

Most apps receive timestamps as ISO strings or `Date` objects. Convert them into the timezone you care about, work with them, and send UTC back:

```ts
import { toZonedTime, addDays, format, toIso } from '@gobrand/tiempo';

// From your API or database
const createdAt = toZonedTime('2026-03-14T18:30:00Z', 'Europe/Madrid');

format(createdAt, 'EEE d MMM, HH:mm'); // "Sat 14 Mar, 19:30"

const followUp = addDays(createdAt, 3);

toIso(followUp); // "2026-03-17T18:30:00Z"
```

## Databases and ORMs

ORMs usually hand you a `Date` or an ISO string. Drizzle, for example, returns a `Date` for `mode: 'date'` timestamp columns and a string for `mode: 'string'`. `toZonedTime` accepts both, and `toDate` / `toIso` convert back:

```ts
import { toZonedTime, addWeeks, toDate, toIso } from '@gobrand/tiempo';

const post = await db.query.posts.findFirst();

// Works for both Date and ISO string columns
const publishedAt = toZonedTime(post.publishedAt, 'America/New_York');
const republishAt = addWeeks(publishedAt, 1);

await db.update(posts).set({
  republishAt: toDate(republishAt), // mode: 'date'
  // republishAt: toIso(republishAt), // mode: 'string'
});
```

Store UTC (`toIso` or `toDate`) and convert to a timezone only when you need local calendar logic or display.

## Next steps

- [API conventions](https://tiempo.gobrand.app/docs/api-conventions) explains the four value types and argument order.
- [Coming from date-fns](https://tiempo.gobrand.app/docs/date-fns) maps the functions you already know.
- [Recipes](https://tiempo.gobrand.app/docs/recipes) has complete examples for common scheduling tasks.
