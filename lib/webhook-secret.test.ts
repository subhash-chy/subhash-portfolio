import { describe, expect, it } from "vitest";
import { isValidSecret } from "../pages/api/webhook";

describe("isValidSecret", () => {
  const secret = "a-very-long-webhook-secret-value-1234567890";

  it("accepts the exact secret", () => {
    expect(isValidSecret(secret, secret)).toBe(true);
  });

  it("rejects a wrong secret of the same length", () => {
    expect(isValidSecret("b-very-long-webhook-secret-value-1234567890", secret)).toBe(false);
  });

  it("rejects a secret that is a prefix of the real one", () => {
    expect(isValidSecret("a-very-long-webhook-secret", secret)).toBe(false);
  });

  it("rejects a longer value", () => {
    expect(isValidSecret(`${secret}-extra`, secret)).toBe(false);
  });

  it("is case-sensitive", () => {
    expect(isValidSecret(secret.toUpperCase(), secret)).toBe(false);
  });

  it("rejects a missing or empty supplied secret", () => {
    expect(isValidSecret(undefined, secret)).toBe(false);
    expect(isValidSecret("", secret)).toBe(false);
  });

  it("rejects when no expected secret is configured — closed, not open", () => {
    expect(isValidSecret("anything", "")).toBe(false);
    expect(isValidSecret("", "")).toBe(false);
  });

  it("rejects a secret differing only in the final character", () => {
    // Guards against a comparison that stops early or compares only part of
    // the value; the whole digest must match.
    expect(isValidSecret(`${secret.slice(0, -1)}9`, secret)).toBe(false);
  });
});
