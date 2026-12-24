import { describe, expect, it } from "vitest";
import { formatDate, toIsoString } from "./date";

describe("formatDate", () => {
  it("formats in UTC, so the server and the client agree", () => {
    // 23:30 UTC on the 1st: a local-time format in a +13 zone would say "Jan 2".
    expect(formatDate("2024-03-01T23:30:00Z")).toBe("Mar 1, 2024");
  });

  it("accepts a Date instance", () => {
    expect(formatDate(new Date("2023-12-25T00:00:00Z"))).toBe("Dec 25, 2023");
  });

  it("honours extra Intl options", () => {
    expect(formatDate("2024-03-01T00:00:00Z", { month: "long", year: "numeric" })).toBe(
      "March 2024"
    );
  });

  it.each([null, undefined, ""])("returns an empty string for %s", (value) => {
    expect(formatDate(value)).toBe("");
  });

  it("returns an empty string rather than throwing on junk", () => {
    expect(formatDate("not a date")).toBe("");
  });
});

describe("toIsoString", () => {
  it("normalises an offset timestamp to UTC ISO 8601", () => {
    expect(toIsoString("2024-03-01T05:30:00+05:45")).toBe("2024-02-29T23:45:00.000Z");
  });

  it("normalises a bare date", () => {
    expect(toIsoString("2024-01-02")).toBe("2024-01-02T00:00:00.000Z");
  });

  it("accepts a Date instance", () => {
    expect(toIsoString(new Date("2024-01-02T03:04:05Z"))).toBe("2024-01-02T03:04:05.000Z");
  });

  it.each([null, undefined, "", "nonsense"])("returns undefined for %s", (value) => {
    expect(toIsoString(value)).toBeUndefined();
  });
});
