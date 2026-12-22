import type { Temporal as TemporalTypes } from 'temporal-polyfill/full';

/**
 * @internal
 * Stand-in for `temporal-polyfill/full` in the `@gobrand/tiempo/native` build (see
 * `scripts/build.ts`), so no polyfill code is bundled.
 */
const runtime = (globalThis as { Temporal?: typeof TemporalTypes }).Temporal;

if (!runtime) {
  throw new TypeError(
    "@gobrand/tiempo/native needs a runtime with built-in Temporal (Node.js 26+, recent browsers). Import '@gobrand/tiempo' instead, or load a Temporal polyfill before this module."
  );
}

export const Temporal: typeof TemporalTypes = runtime;
