import { describe, expect, it, vi } from "vitest";
import type { NextApiResponse } from "next";
import {
  SESSION_MAX_AGE,
  clearTokenCookie,
  getAuthToken,
  sessionCookieName,
  setTokenCookie,
} from "./cookie";

/** Minimal response double: the helpers only ever call `setHeader`. */
const fakeResponse = () => {
  const headers = new Map<string, unknown>();

  return {
    setHeader: vi.fn((name: string, value: unknown) => headers.set(name, value)),
    header: (name: string) => headers.get(name),
  };
};

describe("sessionCookieName", () => {
  it("uses the __Host- prefix in production", () => {
    expect(sessionCookieName(true)).toBe("__Host-api_admin_token");
  });

  it("uses the bare name in development, where there is no HTTPS", () => {
    expect(sessionCookieName(false)).toBe("api_admin_token");
  });
});

describe("setTokenCookie", () => {
  it("sets an http-only session cookie plus the readable indicator", () => {
    const res = fakeResponse();
    setTokenCookie(res as unknown as NextApiResponse, "sealed-token");

    const [session, indicator] = res.header("Set-Cookie") as string[];

    expect(session).toContain("api_admin_token=sealed-token");
    expect(session).toContain("HttpOnly");
    expect(session).toContain("SameSite=Lax");
    expect(session).toContain("Path=/");
    expect(session).toContain(`Max-Age=${SESSION_MAX_AGE}`);

    expect(indicator).toContain("authenticated=true");
    // The indicator carries no secret, so script may read it.
    expect(indicator).not.toContain("HttpOnly");
  });
});

describe("clearTokenCookie", () => {
  it("expires every cookie it previously set", () => {
    const res = fakeResponse();
    clearTokenCookie(res as unknown as NextApiResponse);

    const cookies = res.header("Set-Cookie") as string[];

    expect(cookies.length).toBeGreaterThanOrEqual(2);
    for (const cookie of cookies) {
      expect(cookie).toContain("Max-Age=0");
      expect(cookie).toContain("Expires=Thu, 01 Jan 1970");
    }

    // The legacy name is expired too, so a session created before the __Host-
    // prefix existed cannot survive a sign-out.
    expect(cookies.some((cookie) => cookie.startsWith("api_admin_token=;"))).toBe(true);
    expect(cookies.some((cookie) => cookie.startsWith("authenticated=;"))).toBe(true);
  });
});

describe("getAuthToken", () => {
  const PREFIXED = "__Host-api_admin_token";

  it("reads the prefixed cookie", () => {
    expect(getAuthToken({ [PREFIXED]: "token-value" }, PREFIXED)).toBe("token-value");
  });

  it("reads the cookie name the current environment uses", () => {
    const name = sessionCookieName();
    expect(getAuthToken({ [name]: "token-value" })).toBe("token-value");
  });

  it("falls back to the unprefixed cookie from an older deployment", () => {
    expect(getAuthToken({ api_admin_token: "legacy-token" }, PREFIXED)).toBe("legacy-token");
  });

  it("prefers the prefixed cookie when both are present", () => {
    expect(getAuthToken({ [PREFIXED]: "new", api_admin_token: "old" }, PREFIXED)).toBe(
      "new"
    );
  });

  it.each([undefined, {}, { other: "value" }])("returns undefined for %s", (cookies) => {
    expect(getAuthToken(cookies)).toBeUndefined();
  });

  it("treats an empty cookie value as no session", () => {
    expect(getAuthToken({ api_admin_token: "" })).toBeUndefined();
  });

  it("ignores an empty prefixed cookie in favour of a usable legacy one", () => {
    expect(
      getAuthToken({ [PREFIXED]: "", api_admin_token: "legacy-token" }, PREFIXED)
    ).toBe("legacy-token");
  });
});
