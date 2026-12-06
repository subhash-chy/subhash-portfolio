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

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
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
