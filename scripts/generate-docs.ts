/**
 * Documentation Generator
 *
 * API reference source: MDX files in www/content/docs/
 * Skill index/type guidance: templates in this script
 * Manual task guidance: skills/tiempo/references/best-practices/
 * Generates:
 * 1. Skill reference markdown files (skills/tiempo/references/)
 * 2. llms.txt (www/public/llms.txt)
 * 3. SKILL.md index (skills/tiempo/SKILL.md)
 *
 * Usage: pnpm generate:docs
 * Set SYNC_GLOBAL_SKILL=1 to also sync to ~/.claude/skills/tiempo
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { DOC_CATEGORIES } from './categories.ts';

const DOCS_DIR = 'www/content/docs';
const GUIDES_DIR = 'www/content/guides';
const BLOG_DIR = 'www/content/blog';
const SKILL_REFS_DIR = 'skills/tiempo/references';
const LLMS_TXT_PATH = 'www/public/llms.txt';
const SKILL_MD_PATH = 'skills/tiempo/SKILL.md';
const PUBLIC_DIR = 'www/public';
const PUBLIC_AGENT_SKILLS_DIR = path.join(PUBLIC_DIR, '.well-known/agent-skills');
const PUBLIC_MARKDOWN_DIR = path.join(PUBLIC_DIR, '.well-known/markdown');

export const SITE_URL = 'https://tiempo.gobrand.app';
export const DOCS_URL = `${SITE_URL}/docs`;

// Global skill directory (synced alongside repo skills)
const GLOBAL_SKILL_DIR = path.join(os.homedir(), '.claude/skills/tiempo');
const GLOBAL_SKILL_REFS_DIR = path.join(GLOBAL_SKILL_DIR, 'references');
const GLOBAL_SKILL_MD_PATH = path.join(GLOBAL_SKILL_DIR, 'SKILL.md');

// Writing into the user's home directory (~/.claude/skills/tiempo) only
// happens when explicitly opted in, so `pnpm build` / CI never mutate global
// state. Run `SYNC_GLOBAL_SKILL=1 pnpm generate:docs` to sync.
const SYNC_GLOBAL_SKILL =
  process.env.SYNC_GLOBAL_SKILL === '1' || process.env.SYNC_GLOBAL_SKILL === 'true';

// Category metadata for llms.txt
const CATEGORY_TITLES: Record<string, string> = {
  conversion: 'Conversion',
  'current-time': 'Current Time',
  formatting: 'Formatting & Parsing',
  arithmetic: 'Arithmetic',
  boundaries: 'Boundaries',
  rounding: 'Rounding',
  comparison: 'Comparison',
  selection: 'Sorting & Selection',
  difference: 'Difference',
  'business-days': 'Business Days',
  intervals: 'Intervals',
  utilities: 'Utilities'
};

// Top-level guides copied into the skill's references
const SKILL_GUIDES = new Set(['date-fns']);

// Functions to group under "Optional" in llms.txt
const OPTIONAL_FUNCTIONS = new Set([
  'add-milliseconds',
  'add-microseconds',
  'add-nanoseconds',
  'sub-milliseconds',
  'sub-microseconds',
  'sub-nanoseconds',
  'difference-in-milliseconds',
  'difference-in-microseconds',
  'difference-in-nanoseconds',
  'is-same-hour',
  'is-same-minute',
  'is-same-second',
  'is-same-millisecond',
  'is-same-microsecond',
  'is-same-nanosecond',
  'is-plain-date-before',
  'is-plain-date-after',
  'is-plain-date-equal',
  'is-plain-time-before',
  'is-plain-time-after',
  'is-plain-time-equal'
]);

// Rules every agent needs before choosing a function. Shared by llms.txt and SKILL.md.
const CORE_RULES = [
  '- **Pick the type that says what the value is.** `Instant`: a moment (timestamps, logs). `ZonedDateTime`: a moment in a place (UI, scheduling). `PlainDate`: a calendar date (birthdays, due dates). `PlainTime`: a clock time (opening hours).',
  "- **Instant inputs mean UTC.** Calendar operations on an Instant (`startOfDay`, `addDays`, `isSameDay`) use UTC, and datetime results are UTC ZonedDateTimes. For a user's calendar, convert first: `toZonedTime(instant, timezone)`.",
  '- **ZonedDateTime keeps its timezone; PlainDate stays a date.** Arithmetic is DST-safe.',
  '- **Argument order follows date-fns.** Differences take `(laterDate, earlierDate)`; intervals take `{ start, end }`.',
  "- **Domains don't mix.** Comparing a PlainDate with an Instant is a TypeScript error and throws a TypeError. Convert explicitly.",
  "- **Days of the week use Temporal's numbers.** 1 is Monday and 7 is Sunday, as in `dayOfWeek`. Weeks start on Monday unless you pass `{ weekStartsOn: 7 }`; date-fns's 0 for Sunday throws.",
  '- **"Today" needs a place.** `today(timezone)`, `now(timezone)`, `isToday(date, timezone)`.',
  '- **Store exact moments as UTC ISO strings** (`toIso(instant)`); store date-only values as `YYYY-MM-DD`.'
];

interface DocFile {
  slug: string;
  category: string;
  title: string;
  description: string;
  body: string;
  filePath: string;
  pathname: string;
  published?: string;
  updated?: string;
  author?: string;
}

interface MetaJson {
  title: string;
  description?: string;
  icon?: string;
  pages: string[];
}

/**
 * Parse MDX frontmatter and body
 */
function parseMdx(content: string): {
  frontmatter: Record<string, string>;
  body: string;
} {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!frontmatterMatch) {
    return { frontmatter: {}, body: content };
  }

  const frontmatter: Record<string, string> = {};
  const frontmatterLines = frontmatterMatch[1].split('\n');
  for (const line of frontmatterLines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim();
      frontmatter[key] = value.replace(/^(['"])(.*)\1$/, '$2');
    }
  }

  return { frontmatter, body: frontmatterMatch[2] };
}

/**
 * Load MDX pages from a directory in the given order; `index` is the folder's own URL.
 */
function loadPages(dir: string, baseUrl: string, slugs: string[]): DocFile[] {
  const docs: DocFile[] = [];

  for (const slug of slugs) {
    const filePath = path.join(dir, `${slug}.mdx`);
    if (!fs.existsSync(filePath)) {
      console.warn(`Warning: ${filePath} not found`);
      continue;
    }

    const { frontmatter, body } = parseMdx(fs.readFileSync(filePath, 'utf-8'));
    docs.push({
      slug,
      category: path.basename(dir),
      title: frontmatter.title || slug,
      description: frontmatter.description || '',
      body,
      filePath,
      pathname: slug === 'index' ? baseUrl : `${baseUrl}/${slug}`,
      published: frontmatter.published,
      updated: frontmatter.updated,
      author: frontmatter.author
    });
  }

  return docs;
}

function metaPages(dir: string): string[] {
  const metaPath = path.join(dir, 'meta.json');
  if (!fs.existsSync(metaPath)) return [];
  return (JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as MetaJson).pages;
}

/**
 * Load the MDX pages of one docs folder, in meta.json order
 */
function loadFolder(category: string): DocFile[] {
  const dir = path.join(DOCS_DIR, category);
  return loadPages(dir, `/docs/${category}`, metaPages(dir));
}

function loadGuides(): DocFile[] {
  return loadPages(GUIDES_DIR, '/guides', metaPages(GUIDES_DIR));
}

/**
 * Blog posts, newest first
 */
function loadPosts(): DocFile[] {
  const slugs = fs
    .readdirSync(BLOG_DIR)
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => name.slice(0, -'.mdx'.length));
  return loadPages(BLOG_DIR, '/blog', slugs).sort((a, b) =>
    (b.published ?? '').localeCompare(a.published ?? '')
  );
}

/**
 * Load the function reference pages
 */
function loadDocFiles(): DocFile[] {
  return DOC_CATEGORIES.flatMap((category) => loadFolder(category));
}

function loadTopLevelDocFiles(): DocFile[] {
  const metaPath = path.join(DOCS_DIR, 'meta.json');
  const meta: MetaJson = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  const docs: DocFile[] = [];

  for (const slug of meta.pages) {
    const filePath = path.join(DOCS_DIR, `${slug}.mdx`);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, 'utf-8');
    const { frontmatter, body } = parseMdx(content);
    docs.push({
      slug,
      category: '',
      title: frontmatter.title || slug,
      description: frontmatter.description || '',
      body,
      filePath,
      pathname: slug === 'index' ? '/docs' : `/docs/${slug}`
    });
  }

  return docs;
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Content-Signal: ai-train=yes, search=yes, ai-input=yes',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    ''
  ].join('\n');
}

export interface SitemapEntry {
  pathname: string;
  lastmod?: string;
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map(({ pathname, lastmod }) =>
      lastmod
        ? `  <url><loc>${SITE_URL}${pathname}</loc><lastmod>${lastmod}</lastmod></url>`
        : `  <url><loc>${SITE_URL}${pathname}</loc></url>`
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
    ''
  ].join('\n');
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// RSS 2.0 wants RFC 822 dates; posts are dated by day, so use midnight UTC.
function rfc822(day: string): string {
  return new Date(`${day}T00:00:00Z`).toUTCString();
}

export function buildRssXml(
  posts: Pick<DocFile, 'title' | 'description' | 'pathname' | 'published'>[]
): string {
  const items = posts.map((post) => {
    const url = `${SITE_URL}${post.pathname}`;
    return [
      '    <item>',
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid>${url}</guid>`,
      `      <description>${escapeXml(post.description)}</description>`,
      `      <pubDate>${rfc822(post.published ?? '')}</pubDate>`,
      '    </item>'
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>tiempo blog</title>',
    `    <link>${SITE_URL}/blog</link>`,
    `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Releases and notes on dates, times, and the Temporal API in JavaScript and TypeScript.</description>',
    '    <language>en</language>',
    ...items,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n');
}

export function markdownAssetPath(pathname: string): string {
  const docsPath = pathname === '/' ? '/index' : pathname === '/docs' ? '/docs/index' : pathname;
  return `/.well-known/markdown${docsPath}.md`;
}

export function buildAgentSkillsIndex(skillDigest: string) {
  return {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json' as const,
    skills: [
      {
        name: 'tiempo' as const,
        type: 'skill-md' as const,
        description:
          'Use tiempo for timezone-safe date and time handling with the Temporal API in TypeScript and JavaScript.',
        url: '/.well-known/agent-skills/tiempo/SKILL.md' as const,
        digest: `sha256:${skillDigest}`
      }
    ]
  };
}

export function buildMarkdownDocument({ title, body }: Pick<DocFile, 'title' | 'body'>): string {
  let insideCodeFence = false;
  const lines: string[] = [];

  for (const line of body.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      insideCodeFence = !insideCodeFence;
      lines.push(line);
      continue;
    }

    if (!insideCodeFence && line.startsWith('import ')) continue;
    if (!insideCodeFence && ['<Cards>', '</Cards>'].includes(line.trim())) {
      continue;
    }

    if (!insideCodeFence) {
      const card = line.match(
        /^\s*<Card title="([^"]+)" href="([^"]+)" description="([^"]+)" \/>\s*$/
      );
      if (card) {
        const href = card[2].startsWith('/') ? `${SITE_URL}${card[2]}` : card[2];
        lines.push(`- [${card[1]}](${href}): ${card[3]}`);
        continue;
      }
    }

    lines.push(line);
  }

  const markdown = lines
    .join('\n')
    .trim()
    .replace(/\]\((\/[^)]+)\)/g, `](${SITE_URL}$1)`);

  return `# ${title}\n\n${markdown}\n`;
}

/**
 * Generate skill reference markdown from MDX
 */
function generateSkillMarkdown(doc: DocFile): string {
  return buildMarkdownDocument(doc);
}

/**
 * Generate all skill reference files
 */
function generateSkillRefs(docs: DocFile[], guides: DocFile[]): void {
  console.log('Generating skill reference files...');

  for (const guide of guides) {
    const outPath = path.join(SKILL_REFS_DIR, `${guide.slug}.md`);
    fs.writeFileSync(outPath, generateSkillMarkdown(guide));
    console.log(`  ✓ ${outPath}`);
  }

  for (const category of DOC_CATEGORIES) {
    fs.rmSync(path.join(SKILL_REFS_DIR, category), {
      recursive: true,
      force: true
    });
  }

  for (const doc of docs) {
    const markdown = generateSkillMarkdown(doc);

    // Write to repo
    const outDir = path.join(SKILL_REFS_DIR, doc.category);
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `${doc.slug}.md`);
    fs.writeFileSync(outPath, markdown);
    console.log(`  ✓ ${outPath}`);

    // Write to global skill directory (opt-in)
    if (SYNC_GLOBAL_SKILL) {
      const globalOutDir = path.join(GLOBAL_SKILL_REFS_DIR, doc.category);
      fs.mkdirSync(globalOutDir, { recursive: true });
      const globalOutPath = path.join(globalOutDir, `${doc.slug}.md`);
      fs.writeFileSync(globalOutPath, markdown);
    }
  }

  if (SYNC_GLOBAL_SKILL) {
    console.log(`  ✓ Synced to ${GLOBAL_SKILL_REFS_DIR}`);
  }
}

/**
 * Generate llms.txt
 */
function generateLlmsTxt(docs: DocFile[], guides: DocFile[], posts: DocFile[]): void {
  console.log('Generating llms.txt...');

  const lines: string[] = [
    '# tiempo',
    '',
    '> date-fns-style functions for the Temporal API: timezone conversion, zero-bundle Intl formatting and duration/relative-time formatting, DST-safe arithmetic, comparison, sorting, business days, and intervals.',
    '',
    "Install with `pnpm add @gobrand/tiempo` and import functions by name: `import { addDays, format } from '@gobrand/tiempo'`. On runtimes with native `Temporal` (Node.js 26+, modern browsers), import from `'@gobrand/tiempo/native'` for zero polyfill bundle overhead. To create `Temporal` values, import it from tiempo too: `import { Temporal } from \'@gobrand/tiempo\'`. It is the built-in one where the runtime has it, and a polyfill elsewhere.",
    '',
    '## Core rules',
    '',
    ...CORE_RULES,
    '',
    '## Docs',
    '',
    `- [Introduction](${DOCS_URL}): Overview of tiempo and key features`,
    `- [Installation](${DOCS_URL}/installation): Getting started with tiempo in your project`,
    `- [Coming from date-fns](${DOCS_URL}/date-fns): Function mapping and the differences that matter`,
    `- [API conventions](${DOCS_URL}/api-conventions): Argument order, interval objects, Temporal domains and return types`,
    `- [TypeScript](${DOCS_URL}/typescript): Type-safe datetime handling with timezone autocomplete`,
    `- [Type Matrix](${DOCS_URL}/type-matrix): Input, timezone, and return mappings for every public function`,
    `- [Recipes](${DOCS_URL}/recipes): Common timezone-safe datetime workflows`,
    `- [AI Resources](${DOCS_URL}/ai-resources): Machine-readable documentation and Agent Skill discovery`,
    '',
    '## Guides',
    '',
    ...guides.map(
      (guide) => `- [${guide.title}](${SITE_URL}${guide.pathname}): ${guide.description}`
    ),
    '',
    '## Blog',
    '',
    ...posts.map((post) => `- [${post.title}](${SITE_URL}${post.pathname}): ${post.description}`),
    ''
  ];

  // Group docs by category
  const byCategory = new Map<string, DocFile[]>();
  const optionalDocs: DocFile[] = [];

  for (const doc of docs) {
    if (OPTIONAL_FUNCTIONS.has(doc.slug)) {
      optionalDocs.push(doc);
    } else {
      const existing = byCategory.get(doc.category) || [];
      existing.push(doc);
      byCategory.set(doc.category, existing);
    }
  }

  // Generate category sections
  for (const category of DOC_CATEGORIES) {
    const categoryDocs = byCategory.get(category);
    if (!categoryDocs || categoryDocs.length === 0) continue;

    lines.push(`## ${CATEGORY_TITLES[category] || category}`);
    lines.push('');

    for (const doc of categoryDocs) {
      const url = `${DOCS_URL}/${doc.category}/${doc.slug}`;
      lines.push(`- [${doc.title}](${url}): ${doc.description}`);
    }

    lines.push('');
  }

  // Add optional section
  if (optionalDocs.length > 0) {
    lines.push('## Optional');
    lines.push('');

    for (const doc of optionalDocs) {
      const url = `${DOCS_URL}/${doc.category}/${doc.slug}`;
      lines.push(`- [${doc.title}](${url}): ${doc.description}`);
    }

    lines.push('');
  }

  fs.writeFileSync(LLMS_TXT_PATH, lines.join('\n'));
  console.log(`  ✓ ${LLMS_TXT_PATH}`);
}

/**
 * Generate SKILL.md index
 */
function generateSkillMd(docs: DocFile[]): void {
  console.log('Generating SKILL.md...');

  const lines: string[] = [
    '---',
    'name: tiempo',
    "description: Use when working with dates, times, timezones, or the Temporal API in TypeScript/JavaScript, or when replacing Date or date-fns. Covers tiempo's timezone-safe functions for conversion, formatting, arithmetic, comparison, sorting, business days, and intervals.",
    '---',
    '',
    '# tiempo - Timezone-Safe Datetime Handling',
    '',
    'date-fns-style functions for the Temporal API with zero-bundle Intl localization (`format`, `intlFormatDistance`, `formatDuration`). Coming from date-fns? See the [mapping](references/date-fns.md).',
    '',
    '```bash',
    'pnpm add @gobrand/tiempo',
    '```',
    '',
    "Import from `@gobrand/tiempo` (uses the built-in `Temporal`, or a polyfill where there is none) or `@gobrand/tiempo/native` on runtimes with built-in `Temporal` (Node.js 26+, modern browsers) for zero polyfill bundle overhead. To create `Temporal` values, import it from tiempo too: `import { Temporal } from '@gobrand/tiempo'`. It is the built-in one where the runtime has it, and a polyfill elsewhere.",
    '',
    '## Core Rules',
    '',
    ...CORE_RULES,
    '',
    '## Best Practices',
    '',
    '- **Choose the timezone for local intent** - Instant conveniences default to UTC; convert explicitly for local calendar work. [details](references/best-practices/explicit-timezone.md)',
    "- **Don't use JavaScript Date** - Use tiempo instead of Date for timezone work. [details](references/best-practices/no-js-date.md)",
    '- **Store timestamps in UTC** - Preserve date-only values and future local scheduling intent separately. [details](references/best-practices/utc-storage.md)',
    '',
    '---',
    ''
  ];

  // Group by category
  const byCategory = new Map<string, DocFile[]>();
  for (const doc of docs) {
    const existing = byCategory.get(doc.category) || [];
    existing.push(doc);
    byCategory.set(doc.category, existing);
  }

  // Generate category tables (all categories have reference links)
  for (const category of DOC_CATEGORIES) {
    const categoryDocs = byCategory.get(category);
    if (!categoryDocs || categoryDocs.length === 0) continue;

    const title = CATEGORY_TITLES[category] || category;
    lines.push(`## ${title}`);
    lines.push('');
    lines.push('| Function | Description | Reference |');
    lines.push('|----------|-------------|-----------|');

    for (const doc of categoryDocs) {
      const refPath = `references/${category}/${doc.slug}.md`;
      lines.push(`| \`${doc.title}()\` | ${doc.description} | [details](${refPath}) |`);
    }

    lines.push('');
  }

  // Add types section
  lines.push('## Types');
  lines.push('');
  lines.push('```ts');
  lines.push("import type { Timezone, IANATimezone } from '@gobrand/tiempo';");
  lines.push('');
  lines.push('// Timezone: suggested IANA names and UTC; arbitrary strings are also accepted');
  lines.push("const tz: Timezone = 'America/New_York';  // Autocomplete for 400+ timezones");
  lines.push('');
  lines.push('// IANATimezone: suggested identifiers plus arbitrary strings (including "UTC")');
  lines.push('// These types provide autocomplete, not runtime timezone validation.');
  lines.push("const iana: IANATimezone = 'Europe/London';");
  lines.push('```');
  lines.push('');

  const content = lines.join('\n');

  // Write to repo
  fs.writeFileSync(SKILL_MD_PATH, content);
  console.log(`  ✓ ${SKILL_MD_PATH}`);

  // Write to global skill directory (opt-in)
  if (SYNC_GLOBAL_SKILL) {
    fs.mkdirSync(GLOBAL_SKILL_DIR, { recursive: true });
    fs.writeFileSync(GLOBAL_SKILL_MD_PATH, content);
    console.log(`  ✓ ${GLOBAL_SKILL_MD_PATH}`);
  }
}

function generateMarkdownAssets(docs: DocFile[]): void {
  console.log('Generating negotiated Markdown assets...');
  fs.rmSync(PUBLIC_MARKDOWN_DIR, { recursive: true, force: true });

  for (const doc of docs) {
    const markdown = buildMarkdownDocument(doc);
    const pathnames = doc.pathname === '/docs' ? [doc.pathname, '/'] : [doc.pathname];

    for (const pathname of pathnames) {
      const outputPath = path.join(PUBLIC_DIR, markdownAssetPath(pathname));
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, markdown);
    }
  }

  console.log(`  ✓ ${PUBLIC_MARKDOWN_DIR}`);
}

function generateAgentSkillAssets(): void {
  console.log('Generating Agent Skill discovery...');
  const publicSkillDir = path.join(PUBLIC_AGENT_SKILLS_DIR, 'tiempo');
  fs.rmSync(PUBLIC_AGENT_SKILLS_DIR, { recursive: true, force: true });
  fs.mkdirSync(publicSkillDir, { recursive: true });

  const publicSkillPath = path.join(publicSkillDir, 'SKILL.md');
  fs.copyFileSync(SKILL_MD_PATH, publicSkillPath);
  fs.cpSync(SKILL_REFS_DIR, path.join(publicSkillDir, 'references'), {
    recursive: true
  });

  const digest = createHash('sha256').update(fs.readFileSync(publicSkillPath)).digest('hex');
  fs.writeFileSync(
    path.join(PUBLIC_AGENT_SKILLS_DIR, 'index.json'),
    `${JSON.stringify(buildAgentSkillsIndex(digest), null, 2)}\n`
  );
  console.log(`  ✓ ${PUBLIC_AGENT_SKILLS_DIR}`);
}

function generateDiscoveryFiles(docs: DocFile[], posts: DocFile[]): void {
  console.log('Generating crawler discovery files...');
  const sitemap: SitemapEntry[] = [
    { pathname: '/' },
    { pathname: '/date-fns' },
    ...docs.map((doc) => ({ pathname: doc.pathname, lastmod: doc.updated ?? doc.published })),
    { pathname: '/blog', lastmod: posts[0]?.published },
    { pathname: '/llms.txt' },
    { pathname: '/.well-known/agent-skills/index.json' }
  ];

  fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), buildRobotsTxt());
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), buildSitemapXml(sitemap));
  fs.writeFileSync(path.join(PUBLIC_DIR, 'rss.xml'), buildRssXml(posts));
  console.log(`  ✓ ${path.join(PUBLIC_DIR, 'robots.txt')}`);
  console.log(`  ✓ ${path.join(PUBLIC_DIR, 'sitemap.xml')}`);
  console.log(`  ✓ ${path.join(PUBLIC_DIR, 'rss.xml')}`);
}

/**
 * Main
 */
function main(): void {
  console.log('📚 Documentation Generator\n');
  console.log('Source: MDX files in www/content/docs/');
  console.log('─'.repeat(50));

  const docs = loadDocFiles();
  const guides = loadGuides();
  const posts = loadPosts();
  const allDocs = [...loadTopLevelDocFiles(), ...guides, ...posts, ...docs];
  console.log(`\nFound ${allDocs.length} doc files\n`);

  // Guides bundled with the skill so it works without fetching the site.
  const skillGuides = allDocs.filter((doc) => SKILL_GUIDES.has(doc.slug));
  generateSkillRefs(docs, skillGuides);
  console.log('');

  generateLlmsTxt(docs, guides, posts);
  console.log('');

  generateSkillMd(docs);
  console.log('');

  generateMarkdownAssets(allDocs);
  console.log('');

  generateAgentSkillAssets();
  console.log('');

  generateDiscoveryFiles(allDocs, posts);
  console.log('');

  console.log('─'.repeat(50));
  console.log('✅ Done!');
}

const entryPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';

if (import.meta.url === entryPath) {
  main();
}
