const MAX_CACHED_FORMATTERS = 50;

/**
 * @internal
 * Building an Intl formatter costs far more than using it, so each cache keeps the ones already
 * built, by locale and options. It empties when full, which keeps memory bounded.
 *
 * The annotation lets bundlers drop the caches of functions an app does not import.
 */
// @__NO_SIDE_EFFECTS__
export function cachedIntl<Locale extends string | string[] | undefined, Options, Formatter>(
  build: (locale: Locale, options: Options) => Formatter
): (locale: Locale, options: Options) => Formatter {
  const formatters = new Map<string, Formatter>();
  return (locale, options) => {
    const key = JSON.stringify([locale, options]);
    let formatter = formatters.get(key);
    if (formatter === undefined) {
      formatter = build(locale, options);
      if (formatters.size >= MAX_CACHED_FORMATTERS) formatters.clear();
      formatters.set(key, formatter);
    }
    return formatter;
  };
}

/** @internal */
export const dateTimeFormat = cachedIntl(
  (locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options)
);
