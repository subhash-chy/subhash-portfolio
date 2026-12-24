import { serialize, type CookieSerializeOptions } from "cookie";
import type { NextApiResponse } from "next";

const TOKEN_NAME = "api_admin_token";
const MAX_AGE = 60 * 60 * 8;

/**
 * `__Host-` prefixed cookies are rejected by the browser unless they are
 * `Secure`, `Path=/` and carry no `Domain`, which stops a compromised sibling
 * subdomain from shadowing the session cookie. The prefix requires HTTPS, so it
 * is only used in production (local development runs on plain http).
 */
export const sessionCookieName = (
  secure: boolean = process.env.NODE_ENV === "production"
): string => (secure ? `__Host-${TOKEN_NAME}` : TOKEN_NAME);

/** The unprefixed name, still read so existing sessions keep working. */
export const LEGACY_TOKEN_NAME = TOKEN_NAME;

/** The lifetime of an admin session, in seconds. */
export const SESSION_MAX_AGE = MAX_AGE;

const createCookie = (
  name: string,
  data: string,
  options: CookieSerializeOptions = {}
): string =>
  serialize(name, data, {
    maxAge: MAX_AGE,
    expires: new Date(Date.now() + MAX_AGE * 1000),
    secure: process.env.NODE_ENV === "production",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    ...options,
  });

/**
 * Flags for the "this browser is signed in" hint the client may read.
 *
 * It carries no secret — the real session is the http-only token — and the UI
 * still has to confirm the session against `/api/admin-user`.
 */
const indicatorOptions: CookieSerializeOptions = { httpOnly: false };

export const setTokenCookie = (res: NextApiResponse, token: string): void => {
  res.setHeader("Set-Cookie", [
    createCookie(sessionCookieName(), token),
    createCookie("authenticated", "true", indicatorOptions),
  ]);
};

/**
 * Expires the session cookies. Same flags as `setTokenCookie`, so the browser
 * actually matches and drops them instead of creating a duplicate cookie.
 */
export const clearTokenCookie = (res: NextApiResponse): void => {
  const expired: CookieSerializeOptions = {
    maxAge: 0,
    expires: new Date(0),
  };

  res.setHeader("Set-Cookie", [
    createCookie(sessionCookieName(), "", expired),
    createCookie(LEGACY_TOKEN_NAME, "", expired),
    createCookie("authenticated", "", { ...indicatorOptions, ...expired }),
  ]);
};

/** Cookies as Next.js exposes them on `req.cookies`. */
type RequestCookies = Partial<Record<string, string>>;

/**
 * Reads the session token, preferring the prefixed (production) cookie.
 *
 * The lookup is ordered by construction — prefixed first, legacy second — rather
 * than by whatever `sessionCookieName()` happens to be in the current
 * environment, so a stale legacy cookie can never shadow the current session.
 */
export const getAuthToken = (
  cookies: RequestCookies = {},
  cookieName: string = sessionCookieName()
): string | undefined =>
  cookies[cookieName] || cookies[LEGACY_TOKEN_NAME] || undefined;
