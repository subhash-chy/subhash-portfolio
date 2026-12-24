import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientIp, rateLimit, resetRateLimits } from "./rate-limit";

const rule = { windowMs: 1000, max: 3 } as const;

describe("rateLimit", () => {
  beforeEach(() => {
    resetRateLimits();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetRateLimits();
  });

  it("allows requests up to the limit and blocks the next one", () => {
    expect(rateLimit("a", rule).allowed).toBe(true);
    expect(rateLimit("a", rule).allowed).toBe(true);
    expect(rateLimit("a", rule).allowed).toBe(true);

    const blocked = rateLimit("a", rule);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("counts down the remaining budget", () => {
    expect(rateLimit("a", rule).remaining).toBe(2);
    expect(rateLimit("a", rule).remaining).toBe(1);
    expect(rateLimit("a", rule).remaining).toBe(0);
  });

  it("tracks each key separately", () => {
    rateLimit("a", rule);
    rateLimit("a", rule);
    rateLimit("a", rule);

    expect(rateLimit("b", rule).allowed).toBe(true);
  });

  it("reports how long to wait", () => {
    rateLimit("a", rule);
    vi.advanceTimersByTime(400);

    const result = rateLimit("a", rule);
    expect(result.retryAfterMs).toBe(600);
  });

  it("resets once the window has passed", () => {
    rateLimit("a", rule);
    rateLimit("a", rule);
    rateLimit("a", rule);
    expect(rateLimit("a", rule).allowed).toBe(false);

    vi.advanceTimersByTime(1000);

    const afterReset = rateLimit("a", rule);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(2);
  });
});

describe("clientIp", () => {
  it("takes the first address from x-forwarded-for", () => {
    expect(
      clientIp({ headers: { "x-forwarded-for": "203.0.113.5, 70.41.3.18" }, socket: {} } as never)
    ).toBe("203.0.113.5");
  });

  it("handles x-forwarded-for arriving as an array", () => {
    expect(
      clientIp({ headers: { "x-forwarded-for": ["198.51.100.9"] }, socket: {} } as never)
    ).toBe("198.51.100.9");
  });

  it("falls back to x-real-ip", () => {
    expect(
      clientIp({ headers: { "x-real-ip": "198.51.100.7" }, socket: {} } as never)
    ).toBe("198.51.100.7");
  });

  it("falls back to the socket address", () => {
    expect(clientIp({ headers: {}, socket: { remoteAddress: "::1" } } as never)).toBe(
      "::1"
    );
  });

  it("returns a stable placeholder when nothing is known", () => {
    expect(clientIp({ headers: {}, socket: {} } as never)).toBe("unknown");
  });

  it("ignores a blank x-forwarded-for rather than returning an empty key", () => {
    expect(
      clientIp({
        headers: { "x-forwarded-for": "   ", "x-real-ip": "198.51.100.7" },
        socket: {},
      } as never)
    ).toBe("198.51.100.7");
  });
});
