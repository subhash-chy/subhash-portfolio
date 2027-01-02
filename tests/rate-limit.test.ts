import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { rateLimit } from "../lib/rate-limit";

const requestFrom = (ip: string) =>
  ({
    headers: { "x-forwarded-for": `${ip}, 10.0.0.1` },
    socket: { remoteAddress: ip },
  }) as never;

const MINUTE = 60_000;

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to the limit, then rejects", () => {
    const req = requestFrom("1.2.3.4");

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(rateLimit(req, "subscribe", 5, 15 * MINUTE)).toBe(true);
    }
    expect(rateLimit(req, "subscribe", 5, 15 * MINUTE)).toBe(false);
  });

  it("does not leak between client IPs or scopes", () => {
    expect(rateLimit(requestFrom("1.1.1.1"), "subscribe", 1, MINUTE)).toBe(true);
    expect(rateLimit(requestFrom("1.1.1.1"), "subscribe", 1, MINUTE)).toBe(
      false
    );
    expect(rateLimit(requestFrom("2.2.2.2"), "subscribe", 1, MINUTE)).toBe(true);
    expect(rateLimit(requestFrom("1.1.1.1"), "sendmail", 1, MINUTE)).toBe(true);
  });

  it("opens a fresh window once the previous one expires", () => {
    const req = requestFrom("3.3.3.3");

    expect(rateLimit(req, "subscribe", 2, 15 * MINUTE)).toBe(true);
    expect(rateLimit(req, "subscribe", 2, 15 * MINUTE)).toBe(true);
    expect(rateLimit(req, "subscribe", 2, 15 * MINUTE)).toBe(false);

    vi.advanceTimersByTime(15 * MINUTE + 1);
    expect(rateLimit(req, "subscribe", 2, 15 * MINUTE)).toBe(true);
  });
});
