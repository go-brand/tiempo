import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOC_CATEGORIES } from './categories';

const read = (file: string) => readFileSync(file, 'utf8');
const sourceFiles = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .map((file) => `${dir}/${file}`);
const testSources = readdirSync('src')
  .filter((file) => file.endsWith('.test.ts'))
  .map((file) => read(`src/${file}`))
  .join('\n');

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const index = read('src/index.ts');
const publicFunctions = readdirSync('src')
  .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
  .map((file) => file.slice(0, -3))
  .filter((name) => name !== 'index' && name !== 'types');
const referencePage = (name: string) =>
  DOC_CATEGORIES.map((category) => `www/content/docs/${category}/${kebab(name)}.mdx`).find(
    existsSync
  );

describe('each public function', () => {
  it.each(publicFunctions)('%s is exported, tested, and documented', (name) => {
    expect(
      index.includes(`from './${name}'`),
      `src/${name}.ts is not exported from src/index.ts. Every top-level src file is public API. Fix: export it from src/index.ts, or move it to src/shared/.`
    ).toBe(true);
    expect(
      new RegExp(`\\b${name}\\b`).test(testSources),
      `${name} is not used by any src/*.test.ts. Every public function needs tests run against both Temporal implementations. Fix: add src/${name}.test.ts.`
    ).toBe(true);
    expect(
      referencePage(name),
      `${name} has no reference page. The docs site, llms.txt, and the tiempo skill are generated from these pages. Fix: add www/content/docs/<category>/${kebab(name)}.mdx and run pnpm build.`
    ).toBeDefined();
  });
});

describe('documentation categories', () => {
  it('scripts/categories.ts lists every docs folder and the site navigation', () => {
    const folders = readdirSync('www/content/docs', { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const navigation = (JSON.parse(read('www/content/docs/meta.json')).pages as string[])
      .filter((page) => page.startsWith('...'))
      .map((page) => page.slice(3));
    const categories = [...DOC_CATEGORIES].sort();
    expect(
      folders.sort(),
      'www/content/docs folders differ from DOC_CATEGORIES. Generators and example tests only read listed categories. Fix: update scripts/categories.ts.'
    ).toEqual(categories);
    expect(
      navigation.sort(),
      'www/content/docs/meta.json categories differ from DOC_CATEGORIES. The site navigation would hide or invent a section. Fix: update meta.json and scripts/categories.ts together.'
    ).toEqual(categories);
  });
});

describe('library source', () => {
  const library = sourceFiles('src');

  it.each(library)('%s follows the Temporal boundary rules', (file) => {
    const source = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    if (file !== 'src/shared/temporal.ts') {
      expect(
        source,
        `${file} imports the polyfill at runtime. The native build only swaps the import in src/shared/temporal.ts. Fix: import { Temporal } from shared/temporal, or use \`import type\`.`
      ).not.toMatch(/^import\s+(?!type\b)[^;]*from '@js-temporal\/polyfill'/m);
    }
    expect(
      source.match(/instanceof\s+(?!Date\b)\w+/g) ?? [],
      `${file} uses instanceof on a non-Date value. Callers may pass native Temporal or polyfill objects, which instanceof tells apart. Fix: use the is* guards from shared/temporal.`
    ).toEqual([]);
    if (file !== 'src/toDate.ts') {
      expect(
        source,
        `${file} creates or reads a JS Date. tiempo only touches Date at the toDate/Date-input boundary. Fix: use Temporal, e.g. Temporal.Now.instant().`
      ).not.toMatch(/new Date\(|\bDate\.(now|parse|UTC)\(/);
    }
  });
});
