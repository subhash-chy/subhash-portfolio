/**
 * W3C Datetime normalization for sitemap `<lastmod>` values.
 *
 * Google Search Console rejects sitemap dates that are not valid W3C Datetime
 * strings. The shapes that typically reach the sitemap from CMS/database values:
 *
 * - Zoneless datetimes:   `2026-04-22T17:14:37` (no `Z` or ±hh:mm → rejected)
 * - SQL timestamps:       `2026-06-28 04:01:26` (space instead of `T`)
 * - Fractional seconds:   `2025-06-25T23:32:46.846779` (microseconds)
 * - Unset-field defaults: `0000-00-00`, `-0001-11-30T00:00:00+00`
 *
 * `toW3CDatetime` maps every one of those to one of the two valid W3C forms —
 * `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS(Z|±hh:mm)` — or returns `undefined` so
 * callers can omit the date entirely. A missing `<lastmod>` is always better
 * than an invalid or fabricated one, so there is deliberately no "now" fallback:
 * timestamps must come from real content modification dates.
 */

/** The exact output contract: every result must match this pattern. */
const W3C_DATETIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2}))?$/;

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Datetime with a `T` separator, optional fractional seconds (stripped from the
 * output), and an optional zone designator. Space-separated SQL timestamps are
 * rewritten to `T` before matching, so they land here too.
 */
const DATETIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|z|[+-]\d{2}:\d{2})?$/;

const OFFSET_PATTERN = /^[+-](\d{2}):(\d{2})$/;

const inRange = (value: number, max: number): boolean =>
  value >= 0 && value <= max;

/** Rejects impossible calendar dates such as `2026-02-30`. */
const isRealCalendarDate = (
  year: number,
  month: number,
  day: number
): boolean => {
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
};

const isValidDateParts = (
  year: number,
  month: number,
  day: number
): boolean => inRange(month, 12) && month >= 1 && isRealCalendarDate(year, month, day);

const isValidOffset = (zone: string): boolean => {
  const offset = OFFSET_PATTERN.exec(zone);
  if (!offset) return zone === "Z";
  const hours = Number(offset[1]);
  const minutes = Number(offset[2]);
  return (
    offset[1] !== undefined &&
    offset[2] !== undefined &&
    inRange(hours, 23) &&
    inRange(minutes, 59)
  );
};

/**
 * Normalizes any timestamp shape a CMS or database can hand us into a valid
 * W3C Datetime string, or `undefined` when the value cannot be trusted.
 *
 * | Input                                 | Output                       |
 * |---------------------------------------|------------------------------|
 * | `Date(2025-06-25T23:32:46.846Z)`      | `2025-06-25T23:32:46Z`       |
 * | `2025-06-25T23:32:46Z`                | unchanged                    |
 * | `2025-01-15T14:30:00+08:00`           | unchanged                    |
 * | `2025-06-25T23:32:46.846779Z`         | `2025-06-25T23:32:46Z`       |
 * | `2026-04-22T17:14:37` (zoneless)      | `2026-04-22T17:14:37Z`       |
 * | `2026-06-28 04:01:26` (SQL)           | `2026-06-28T04:01:26Z`       |
 * | `2026-06-28 04:01:26+05:30` (SQL)     | `2026-06-28T04:01:26+05:30`  |
 * | `2025-01-15` (date only)              | unchanged                    |
 * | `0000-00-00`, `-0001-11-30T00:00:00+00`, `2026-02-30T10:00:00Z`, `""`, `null` | `undefined` |
 */
export const toW3CDatetime = (value: unknown): string | undefined => {
  // Date objects: toISOString() always yields `YYYY-MM-DDTHH:MM:SS.sssZ`;
  // slicing off the milliseconds yields the canonical W3C form.
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? undefined
      : `${value.toISOString().slice(0, 19)}Z`;
  }

  if (typeof value !== "string") return undefined;

  // A space between date and time is the classic raw-SQL shape; the rest of the
  // pipeline only accepts the `T` separator.
  const candidate = value.trim().replace(/^(\d{4}-\d{2}-\d{2})[ ]/, "$1T");
  if (candidate.length === 0) return undefined;

  const dateOnly = DATE_ONLY_PATTERN.exec(candidate);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    if (!year || !month || !day) return undefined;
    return isValidDateParts(Number(year), Number(month), Number(day))
      ? candidate
      : undefined;
  }

  const datetime = DATETIME_PATTERN.exec(candidate);
  if (!datetime) return undefined;

  const [, year, month, day, hour, minute, second, zone] = datetime;
  if (!year || !month || !day || !hour || !minute || !second) return undefined;
  if (!isValidDateParts(Number(year), Number(month), Number(day))) {
    return undefined;
  }
  if (
    !inRange(Number(hour), 23) ||
    !inRange(Number(minute), 59) ||
    !inRange(Number(second), 59)
  ) {
    return undefined;
  }

  // Zoneless datetimes are invalid as output, so UTC is assumed — the same
  // convention used for space-separated SQL timestamps. `z` is uppercased to
  // the canonical designator.
  const normalizedZone = zone ? (zone === "z" ? "Z" : zone) : "Z";
  if (!isValidOffset(normalizedZone)) return undefined;

  const normalized = `${year}-${month}-${day}T${hour}:${minute}:${second}${normalizedZone}`;
  // Guard the contract itself: never emit a value that fails the pattern.
  return W3C_DATETIME_PATTERN.test(normalized) ? normalized : undefined;
};
