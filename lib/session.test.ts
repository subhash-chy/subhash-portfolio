import { afterEach, describe, expect, it } from "vitest";
import { isOwnerEmail, normalizeEmail, ownerEmails, toSessionUser } from "./session";

describe("toSessionUser", () => {
  it("keeps only the fields a session exposes", () => {
    expect(
      toSessionUser({
        email: "owner@example.com",
        issuer: "did:magic:123",
        publicAddress: "0xabc",
        // Unknown keys (Magic returns a lot) must not leak into the app.
        phoneNumber: "+1 555",
        wallet: { type: "magic" },
      })
    ).toEqual({
      email: "owner@example.com",
      issuer: "did:magic:123",
      publicAddress: "0xabc",
    });
  });

  it("nulls out missing optional fields", () => {
    expect(toSessionUser({ email: "owner@example.com" })).toEqual({
      email: "owner@example.com",
      issuer: null,
      publicAddress: null,
    });
  });

  it.each([null, undefined, "string", 42, [], {}])("returns null for %s", (payload) => {
    expect(toSessionUser(payload)).toBeNull();
  });

  it("rejects a payload without a usable email", () => {
    expect(toSessionUser({ issuer: "did:magic:123" })).toBeNull();
    expect(toSessionUser({ email: "" })).toBeNull();
    expect(toSessionUser({ email: 123 })).toBeNull();
  });
});

describe("normalizeEmail", () => {
  it("trims and lower-cases", () => {
    expect(normalizeEmail("  Owner@Example.COM ")).toBe("owner@example.com");
  });

  it.each([null, undefined])("returns an empty string for %s", (value) => {
    expect(normalizeEmail(value)).toBe("");
  });
});

describe("ownerEmails", () => {
  it("splits a comma-separated allowlist", () => {
    expect(ownerEmails("Owner@Example.com, second@example.com")).toEqual([
      "owner@example.com",
      "second@example.com",
    ]);
  });

  it("drops empty entries and whitespace", () => {
    expect(ownerEmails(" a@example.com , , ")).toEqual(["a@example.com"]);
  });

  it("returns an empty list when unset — which closes admin login", () => {
    expect(ownerEmails(undefined)).toEqual([]);
    expect(ownerEmails("")).toEqual([]);
    expect(ownerEmails("   ")).toEqual([]);
  });
});

describe("isOwnerEmail", () => {
  const allowlist = ["owner@example.com"];

  it("matches regardless of case or padding", () => {
    expect(isOwnerEmail("OWNER@example.com", allowlist)).toBe(true);
    expect(isOwnerEmail(" owner@example.com ", allowlist)).toBe(true);
  });

  it("rejects anyone not on the list", () => {
    expect(isOwnerEmail("visitor@example.com", allowlist)).toBe(false);
  });

  it("rejects an empty allowlist — unconfigured means closed, not open", () => {
    expect(isOwnerEmail("owner@example.com", [])).toBe(false);
  });

  it.each([null, undefined, ""])("rejects %s", (value) => {
    expect(isOwnerEmail(value, allowlist)).toBe(false);
  });

  it("reads process.env.OWNER_EMAIL by default", () => {
    const previous = process.env.OWNER_EMAIL;
    process.env.OWNER_EMAIL = "Env@Example.com";

    try {
      expect(isOwnerEmail("env@example.com")).toBe(true);
      expect(isOwnerEmail("someone@example.com")).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.OWNER_EMAIL;
      else process.env.OWNER_EMAIL = previous;
    }
  });
});

afterEach(() => {
  delete process.env.OWNER_EMAIL;
});
