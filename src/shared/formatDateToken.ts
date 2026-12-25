import { type Temporal, isPlainDate } from './temporal';
import { intlPart } from './intlPart';
import { monthName } from './monthName';

/**
 * @internal
 * Prints one era, year, quarter, month, day, or weekday token, or returns undefined for any
 * other token. `hasDay` says whether the whole pattern prints a day of the month.
 */
export function formatDateToken(
  token: string,
  date: Temporal.PlainDate | Temporal.ZonedDateTime,
  locale: string,
  hasDay: boolean
): string | undefined {
  const moment = () => (isPlainDate(date) ? date.toZonedDateTime('UTC') : date);
  switch (token) {
    // Era
    case 'GGGGG':
      return formatPart(moment(), 'era', 'narrow', locale);
    case 'GGGG':
      return formatPart(moment(), 'era', 'long', locale);
    case 'GGG':
    case 'GG':
    case 'G':
      return formatPart(moment(), 'era', 'short', locale);

    // Year
    case 'yyyy':
      return date.year.toString().padStart(4, '0');
    case 'yyy':
      return date.year.toString().padStart(3, '0');
    case 'yy':
      return (date.year % 100).toString().padStart(2, '0');
    case 'y':
      return date.year.toString();

    // Quarter
    case 'QQQQQ':
      return Math.ceil(date.month / 3).toString();
    case 'QQQQ': {
      const quarter = Math.ceil(date.month / 3);
      return `${quarter}${getOrdinalSuffix(quarter)} quarter`;
    }
    case 'QQQ':
      return `Q${Math.ceil(date.month / 3)}`;
    case 'QQ':
      return Math.ceil(date.month / 3)
        .toString()
        .padStart(2, '0');
    case 'Q':
      return Math.ceil(date.month / 3).toString();

    // Month
    case 'MMMMM':
      return formatPart(moment(), 'month', 'narrow', locale);
    case 'MMMM':
      return monthName(moment(), 'long', locale, hasDay);
    case 'MMM':
      return monthName(moment(), 'short', locale, hasDay);
    case 'MM':
      return date.month.toString().padStart(2, '0');
    case 'Mo':
      return `${date.month}${getOrdinalSuffix(date.month)}`;
    case 'M':
      return date.month.toString();

    // Day of month
    case 'do':
      return `${date.day}${getOrdinalSuffix(date.day)}`;
    case 'dd':
      return date.day.toString().padStart(2, '0');
    case 'd':
      return date.day.toString();

    // Day of week
    case 'EEEEEE':
      return formatPart(moment(), 'weekday', 'short', locale).slice(0, 2);
    case 'EEEEE':
      return formatPart(moment(), 'weekday', 'narrow', locale);
    case 'EEEE':
      return formatPart(moment(), 'weekday', 'long', locale);
    case 'EEE':
    case 'EE':
    case 'E':
      return formatPart(moment(), 'weekday', 'short', locale);
    default:
      return undefined;
  }
}

function formatPart(
  moment: Temporal.ZonedDateTime,
  part: 'era' | 'month' | 'weekday',
  style: 'narrow' | 'short' | 'long',
  locale: string
): string {
  return intlPart(moment, part, { [part]: style }, locale);
}

function getOrdinalSuffix(num: number): string {
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return 'st';
  if (j === 2 && k !== 12) return 'nd';
  if (j === 3 && k !== 13) return 'rd';
  return 'th';
}
