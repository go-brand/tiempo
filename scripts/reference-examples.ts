import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';
import { build, transform } from 'esbuild';

export interface ExampleCheck {
  line: string;
  expected: string;
  actual: string;
}

const STATEMENT =
  /^(?:(?:const|let|var|import|export|return|if|for|while|do|function|type|interface)\b|\}|\/\/)/;

/**
 * Rewrites `expression; // result` lines into recorded checks. The expected
 * value is a quoted string, an array literal, or the comment's first word.
 */
function instrument(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const match = line.match(/^(\s*)([^\s].*?);\s*\/\/\s*(\S.*)$/);
      if (!match || STATEMENT.test(match[2]!)) return line;
      const [, indent, expression, comment] = match;
      const quoted = comment!.match(/^"([^"]*)"/);
      const expected = quoted
        ? quoted[1]!
        : comment!.startsWith('[')
          ? comment!
          : comment!.split(/\s/)[0]!;
      return `${indent}__check(${JSON.stringify(line.trim())}, () => (${expression}), ${JSON.stringify(expected)});`;
    })
    .join('\n');
}

export function codeBlocks(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/```(?:ts|typescript)\n([\s\S]*?)```/g)].map((m) => m[1]!);
}

const LIBRARY = '@gobrand/tiempo';

// Bundling the library takes far longer than running an example, so all examples share one bundle.
let library: Promise<Script> | undefined;

function libraryScript(): Promise<Script> {
  library ??= build({
    stdin: {
      contents: `
        import { Temporal } from './src/shared/temporal';
        import * as tiempo from './src/index.ts';
        globalThis.__tiempo = tiempo;
        // Continuation blocks rely on imports shown earlier on the same page.
        Object.assign(globalThis, tiempo, { Temporal });
      `,
      resolveDir: process.cwd(),
      loader: 'ts'
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    logLevel: 'silent'
  }).then((bundle) => new Script(bundle.outputFiles[0]!.text));
  return library;
}

/** Runs one block against the source, in a realm of its own, and returns every recorded check. */
export async function runExample(code: string): Promise<ExampleCheck[]> {
  const [script, example] = await Promise.all([
    libraryScript(),
    transform(instrument(code), { loader: 'ts', format: 'cjs', logLevel: 'silent' })
  ]);
  const checks: ExampleCheck[] = [];
  const context = createContext({
    __check(line: string, evaluate: () => unknown, expected: string) {
      const value = evaluate();
      const actual = expected.startsWith('[') ? JSON.stringify(value) : String(value);
      checks.push({
        line,
        expected: expected.startsWith('[')
          ? JSON.stringify(JSON.parse(expected.replaceAll("'", '"')))
          : expected,
        actual
      });
    },
    require(name: string) {
      if (name !== LIBRARY) throw new Error(`Examples can only import ${LIBRARY}, got ${name}`);
      return context.__tiempo;
    }
  });
  script.runInContext(context);
  new Script(`(function (module, exports) {${example.code}\n})({ exports: {} }, {});`).runInContext(
    context
  );
  return checks;
}
