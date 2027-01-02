import Iron from "@hapi/iron";
import { getAuthToken } from "./cookie";
import { toSessionUser, type SessionUser } from "./session";

/**
 * Server-side admin session verification, shared by every route that touches
 * private data (`/api/subscribers`, `/api/sendmail`, `/api/admin-user` and the
 * admin dashboard's server render).
 *
 * The client-readable `authenticated` cookie is a UI hint only; authorization
 * always comes from unsealing the http-only session token. Anything that cannot
 * be unsealed or narrowed resolves to `null` — callers then respond 401 (API
 * routes) or redirect (the dashboard render).
 */
type CookieSource = { cookies?: Partial<Record<string, string>> };

export const adminSessionFrom = async (
  source: CookieSource
): Promise<SessionUser> => {
  const token = getAuthToken(source.cookies);
  const secret = process.env.MAGIC_ENCRYPTION_SECRET;

  if (!token || !secret) return null;

  try {
    // `Iron.unseal` is declared `Promise<any>`; narrowing the result keeps the
    // payload untyped on the way into any consumer.
    const unsealed: unknown = await Iron.unseal(token, secret, Iron.defaults);
    return toSessionUser(unsealed);
  } catch {
    return null;
  }
};
