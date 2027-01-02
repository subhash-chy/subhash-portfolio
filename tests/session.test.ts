import { describe, expect, it } from "vitest";

import { toSessionUser } from "../lib/session";

describe("toSessionUser", () => {
  it("keeps the three session fields from a valid payload", () => {
    const user = toSessionUser({
      issuer: "did:ethr:0xabc",
      email: "owner@example.com",
      publicAddress: "0xabc",
      unwanted: "dropped",
    });

    expect(user).toEqual({
      issuer: "did:ethr:0xabc",
      email: "owner@example.com",
      publicAddress: "0xabc",
    });
  });

  it("returns null when the email is missing or not a string", () => {
    expect(toSessionUser({ issuer: "did:ethr:0xabc" })).toBeNull();
    expect(toSessionUser({ email: 42 })).toBeNull();
    expect(toSessionUser(null)).toBeNull();
    expect(toSessionUser("session")).toBeNull();
    expect(toSessionUser(undefined)).toBeNull();
  });

  it("tolerates missing optional fields", () => {
    expect(toSessionUser({ email: "owner@example.com" })).toEqual({
      email: "owner@example.com",
      issuer: null,
      publicAddress: null,
    });
  });
});
