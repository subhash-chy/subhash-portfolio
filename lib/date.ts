/**
 * Stable, locale-independent date formatting.
 *
 * `Intl.DateTimeFormat` removes the need for a date library, and pinning the
 * time zone to UTC keeps the server and the client in agreement (no hydration
 * mismatch, no off-by-one days for readers in other time zones).
 */
export const formatDate = (
  value: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {}
): string => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  // `dateStyle` cannot be combined with component options such as `month` —
  // Intl throws "Invalid option" — so the default style is only applied when the
  // caller has not asked for specific fields of its own.
  const usesComponentOptions = [
    "year",
    "month",
    "day",
    "hour",
    "minute",
    "second",
    "weekday",
    "era",
    "timeStyle",
  ].some((key) => key in options);

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    ...(usesComponentOptions ? {} : { dateStyle: "medium" }),
    ...options,
  }).format(date);
};

/** Returns a machine-readable ISO 8601 timestamp, or undefined when invalid. */
export const toIsoString = (
  value: string | Date | null | undefined
): string | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};
