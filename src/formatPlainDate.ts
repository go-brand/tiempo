import type { Temporal } from './shared/temporal';
import { formatDateToken } from './shared/formatDateToken';
import { formatPattern } from './shared/formatPattern';

/** Options for `formatPlainDate`, and for `format` with a PlainDate. */
export interface FormatPlainDateOptions {
  /** Locale for month and weekday names. @default 'en-US' */
  locale?: string;
}

/**
 * Format a Temporal.PlainDate using date-fns-like format tokens.
 * Uses Intl.DateTimeFormat under the hood for locale support.
 *
 * Only supports date-related tokens (no time or timezone tokens).
 *
 * @param date - A Temporal.PlainDate to format
 * @param formatStr - Format string using date-fns tokens (e.g., "yyyy-MM-dd")
 * @param options - Optional configuration for locale
 * @returns Formatted date string
 *
 * @example
 * ```typescript
 * const date = Temporal.PlainDate.from("2025-01-20");
 *
 * formatPlainDate(date, "yyyy-MM-dd"); // "2025-01-20"
 * formatPlainDate(date, "MMMM d, yyyy"); // "January 20, 2025"
 * formatPlainDate(date, "EEEE, MMMM do, yyyy"); // "Monday, January 20th, 2025"
 *
 * // With locale
 * formatPlainDate(date, "MMMM d, yyyy", { locale: "es-ES" }); // "enero 20, 2025"
 * ```
 */
export function formatPlainDate(
  date: Temporal.PlainDate,
  formatStr: string,
  options: FormatPlainDateOptions = {}
): string {
  const { locale = 'en-US' } = options;

  return formatPattern(
    formatStr,
    (token, hasDay) => formatDateToken(token, date, locale, hasDay) ?? token
  );
}
