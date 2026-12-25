import type { Temporal } from './temporal';
import { intlPart } from './intlPart';

type MonthStyle = 'long' | 'short';

const SINGLE_WORD = /^[\p{L}\p{M}]+\.?$/u;

/**
 * @internal
 * A month's name on its own ("март", "3月").
 */
function standaloneMonthName(
  value: Temporal.ZonedDateTime,
  style: MonthStyle,
  locale: string
): string {
  const name = intlPart(value, 'month', { month: style }, locale);
  return /^\p{N}+$/u.test(name) && /^ja\b/i.test(locale) ? `${name}月` : name;
}

/**
 * @internal
 * A month's name as written in a date. Many languages inflect it next to a day: Russian
 * "март" alone, but "5 марта". Intl gives the inflected form when it is asked for a day too.
 */
export function monthName(
  value: Temporal.ZonedDateTime,
  style: MonthStyle,
  locale: string,
  besideDay: boolean
): string {
  const standalone = standaloneMonthName(value, style, locale);
  if (!besideDay) return standalone;
  const inflected = intlPart(value, 'month', { month: style, day: 'numeric' }, locale);
  const usable =
    SINGLE_WORD.test(inflected) && inflected.replace(/\.$/, '') !== standalone.replace(/\.$/, '');
  return usable ? inflected : standalone;
}
