// Compiles src/ to ESM in dist/: one entry per source file, shared code split
// into chunks, dependencies left as imports. Also builds the zero-polyfill
// @gobrand/tiempo/native entry into dist/native/index.js. Declarations come from tsc.
import { readdirSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

const entryPoints = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter(
    (file) =>
      file.endsWith('.ts') &&
      !/\.(test|spec)\.ts$/.test(file) &&
      file !== 'shared/nativeTemporal.ts'
  )
  .map((file) => `src/${file}`);

rmSync('dist', { recursive: true, force: true });

await Promise.all([
  build({
    entryPoints,
    outdir: 'dist',
    outbase: 'src',
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    packages: 'external',
    sourcemap: true,
    logLevel: 'warning'
  }),
  build({
    entryPoints: ['src/index.ts'],
    outfile: 'dist/native/index.js',
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    sourcemap: true,
    logLevel: 'warning',
    alias: { 'temporal-polyfill/full': './src/shared/nativeTemporal.ts' }
  })
]);
