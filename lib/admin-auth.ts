import Iron from "@hapi/iron";
import { getAuthToken } from "./cookie";
import { isOwnerEmail, toSessionUser, type SessionUser } from "./session";

/**
 * Server-side verification of the admin session.
 *
 * Every privileged path (the dashboard page, the subscriber list, the broadcast
 * mailer) goes through here, because "a cookie with the right name exists" is
 * not authentication: the value has to be a seal *we* produced, it has to
 * unseal, and it has to belong to an address on the owner allowlist. Ownership
 * used to be checked in the browser against a `NEXT_PUBLIC_` variable, which
 * published the owner's address in the client bundle.
 */

/** Anything carrying cookies: `NextApiRequest`, or `GetServerSidePropsContext`. */
interface CookieSource {
  cookies?: Partial<Record<string, string>>;
}

/** The verified session, or `null` when the caller may not act as the owner. */
export const readOwnerSession = async (
  source: CookieSource
): Promise<SessionUser> => {
  const token = getAuthToken(source.cookies ?? {});
  const secret = process.env.MAGIC_ENCRYPTION_SECRET;

  if (!token || !secret) return null;

  let unsealed: unknown;
  try {
    // `Iron.unseal` is declared `Promise<any>`; narrowing the result keeps the
    // value from entering the routes untyped.
    unsealed = await Iron.unseal(token, secret, Iron.defaults);
  } catch {
    // Tampered, expired, or sealed with a rotated secret.
    return null;
  }

  const user = toSessionUser(unsealed);
  if (!user) return null;

  return isOwnerEmail(user.email) ? user : null;
};

/** True when `source` carries a valid session belonging to the site owner. */
export const isOwnerRequest = async (source: CookieSource): Promise<boolean> =>
  Boolean(await readOwnerSession(source));
