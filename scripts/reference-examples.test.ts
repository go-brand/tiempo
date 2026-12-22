import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOC_CATEGORIES } from './categories';
import { codeBlocks, runExample } from './reference-examples';

const files = (dir: string, extension: string) =>
  readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .map((name) => `${dir}/${name}`);

const importsOnlyTiempo = (block: string) => {
  const packages = [...block.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
  return packages.length > 0 && packages.every((name) => name === '@gobrand/tiempo');
};

const EXECUTABLE_PAGES = [
  'README.md',
  'www/content/docs/date-fns.mdx',
  'www/content/docs/recipes.mdx',
  ...files('www/content/guides', '.mdx').filter((file) => !file.endsWith('/index.mdx')),
  ...files('www/content/blog', '.mdx'),
  ...DOC_CATEGORIES.flatMap((section) => files(`www/content/docs/${section}`, '.mdx'))
];

describe('reference page examples', () => {
  it.each(EXECUTABLE_PAGES)('%s produces its documented results', async (page) => {
    const examples = codeBlocks(page).filter(importsOnlyTiempo);
    const checks = (await Promise.all(examples.map(runExample))).flat();

    expect(checks.length).toBeGreaterThan(0);
    for (const check of checks) {
      expect(check.actual, check.line).toBe(check.expected);
    }
  });
});

describe('JSDoc examples', () => {
  const sources = files('src', '.ts').filter((file) => !file.endsWith('.test.ts'));

  it.each(sources)('%s does not contradict its result comments', async (file) => {
    const text = readFileSync(file, 'utf8');
    const blocks = [...text.matchAll(/```(?:ts|typescript)\n([\s\S]*?)```/g)].map((m) =>
      m[1]!.replace(/^\s*\* ?/gm, '')
    );

    for (const block of blocks) {
      let checks;
      try {
        checks = await runExample(block);
      } catch (error) {
        // Fragments may use names defined elsewhere; anything else is a broken example.
        expect(String(error)).toMatch(/is not defined/);
        continue;
      }
      for (const { line, expected, actual } of checks) {
        // Prose comments such as `// → 14:00` or `// ~0.67` are illustrations, not values.
        if (/^[→~]/.test(expected)) continue;
        expect(actual.startsWith(expected.replace(/[:,n]$/, '')), `${line} → ${actual}`).toBe(true);
      }
    }
  });
});
