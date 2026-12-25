import { consumeToken } from './formatTokens';

type Segment = { literal: string } | { token: string };

function readSegments(pattern: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  while (i < pattern.length) {
    const char = pattern[i]!;
    if (char === "'") {
      // '' is a literal quote; 'text' is literal text with '' for a quote inside.
      if (pattern[i + 1] === "'") {
        segments.push({ literal: "'" });
        i += 2;
        continue;
      }
      let literal = '';
      for (i++; i < pattern.length; i++) {
        if (pattern[i] !== "'") literal += pattern[i];
        else if (pattern[i + 1] === "'") ((literal += "'"), i++);
        else break;
      }
      segments.push({ literal });
      i++;
      continue;
    }
    const token = consumeToken(pattern, i, char);
    segments.push(token === null ? { literal: char } : { token });
    i += token?.length ?? 1;
  }
  return segments;
}

/**
 * @internal
 * Prints a pattern: quoted text and unknown characters as they are, and each token through
 * `formatToken`, which also learns whether the pattern prints a day of the month.
 */
export function formatPattern(
  pattern: string,
  formatToken: (token: string, hasDay: boolean) => string
): string {
  const segments = readSegments(pattern);
  const hasDay = segments.some((segment) => 'token' in segment && /^d/.test(segment.token));
  return segments
    .map((segment) => ('token' in segment ? formatToken(segment.token, hasDay) : segment.literal))
    .join('');
}
