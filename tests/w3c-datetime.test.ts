import { describe, expect, it } from "vitest";

import { toW3CDatetime } from "../lib/w3c-datetime";

/**
 * Google validates `<lastmod>` against the W3C Datetime profile; every value
 * the sitemap emits must match this exactly.
 */
const W3C_DATETIME =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2}))?$/;

describe("toW3CDatetime", () => {
  it("passes already-valid values through unchanged", () => {
    expect(toW3CDatetime("2025-06-25T23:32:46Z")).toBe("2025-06-25T23:32:46Z");
    expect(toW3CDatetime("2025-01-15T14:30:00+08:00")).toBe(
      "2025-01-15T14:30:00+08:00"
    );
    expect(toW3CDatetime("2025-01-15")).toBe("2025-01-15");
  });

  it("strips fractional seconds", () => {
    expect(toW3CDatetime("2025-06-25T23:32:46.846779Z")).toBe(
      "2025-06-25T23:32:46Z"
    );
    expect(toW3CDatetime("2024-03-01T09:12:33.123456+00:00")).toBe(
      "2024-03-01T09:12:33+00:00"
    );
    expect(toW3CDatetime("2025-06-25T23:32:46.000")).toBe(
      "2025-06-25T23:32:46Z"
    );
  });

  it("adds the UTC designator to zoneless datetimes", () => {
    expect(toW3CDatetime("2026-04-22T17:14:37")).toBe("2026-04-22T17:14:37Z");
  });

  it("normalizes space-separated SQL timestamps", () => {
    expect(toW3CDatetime("2026-06-28 04:01:26")).toBe("2026-06-28T04:01:26Z");
    expect(toW3CDatetime("2026-06-28 04:01:26.999")).toBe(
      "2026-06-28T04:01:26Z"
    );
    expect(toW3CDatetime("2026-06-28 04:01:26+05:30")).toBe(
      "2026-06-28T04:01:26+05:30"
    );
  });

  it("converts Date objects to the canonical UTC form", () => {
    expect(toW3CDatetime(new Date("2025-06-25T23:32:46.846Z"))).toBe(
      "2025-06-25T23:32:46Z"
    );
    expect(toW3CDatetime(new Date("not a date"))).toBeUndefined();
  });

  it("rejects unset-field defaults and malformed values", () => {
    expect(toW3CDatetime("0000-00-00")).toBeUndefined();
    expect(toW3CDatetime("-0001-11-30T00:00:00+00")).toBeUndefined();
    expect(toW3CDatetime("2024/09/15")).toBeUndefined();
    expect(toW3CDatetime("2024-9-15")).toBeUndefined();
    expect(toW3CDatetime("999999-01-01")).toBeUndefined();
    expect(toW3CDatetime("not-a-date")).toBeUndefined();
    expect(toW3CDatetime("")).toBeUndefined();
    expect(toW3CDatetime("   ")).toBeUndefined();
    expect(toW3CDatetime(null)).toBeUndefined();
    expect(toW3CDatetime(undefined)).toBeUndefined();
    expect(toW3CDatetime(42)).toBeUndefined();
  });

  it("rejects impossible calendar dates and out-of-range times", () => {
    expect(toW3CDatetime("2026-02-30T10:00:00Z")).toBeUndefined();
    expect(toW3CDatetime("2026-13-01")).toBeUndefined();
    expect(toW3CDatetime("2026-04-22T25:00:00Z")).toBeUndefined();
    expect(toW3CDatetime("2026-04-22T12:60:00Z")).toBeUndefined();
  });

  it("only ever returns W3C Datetime output", () => {
    const values = [
      "2025-06-25T23:32:46Z",
      "2026-04-22T17:14:37",
      "2026-06-28 04:01:26",
      "2025-01-15",
      "2024-03-01T09:12:33.123456+00:00",
      new Date("2027-01-01T00:00:00Z"),
    ];

    for (const value of values) {
      const result = toW3CDatetime(value);
      expect(result).toBeDefined();
      expect(W3C_DATETIME.test(result as string)).toBe(true);
    }
  });
});
