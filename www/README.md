# tiempo website

The source of [tiempo.gobrand.app](https://tiempo.gobrand.app), built with TanStack Start and Fumadocs and served by Cloudflare Workers.

```bash
pnpm install --dir ..   # the type check imports the library's dev dependencies
pnpm install
pnpm dev                # local server
pnpm types:check
pnpm run deploy         # build and publish the site
```

Pages live in `content/`. After editing them, run `pnpm generate:docs` in the repository root to update `llms.txt`, the Agent Skill, and the Markdown copies.
