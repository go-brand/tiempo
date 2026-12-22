import { defineConfig } from 'vitest/config';

// Run the suite once per available Temporal implementation. `temporal-polyfill/full` resolves to
// the built-in `Temporal` when the runtime has one (Node >= 26), so the polyfill project aliases it
// to the polyfill itself, and the native project exists only where there is something native to test.
const hasNative = 'Temporal' in globalThis;

export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: { 'temporal-polyfill/full': 'temporal-polyfill/full/implementation' }
        },
        test: { name: 'polyfill' }
      },
      ...(hasNative ? [{ test: { name: 'native' } }] : [])
    ]
  }
});
