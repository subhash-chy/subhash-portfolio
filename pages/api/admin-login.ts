import type { NextApiRequest, NextApiResponse } from "next";
import { Magic } from "@magic-sdk/admin";
import Iron from "@hapi/iron";
import { allowMethod, reportError } from "../../lib/api";
import { setTokenCookie } from "../../lib/cookie";
import { isOwnerEmail, ownerEmails } from "../../lib/session";

const bearerToken = (req: NextApiRequest): string | undefined => {
  const header = req.headers.authorization;
  if (typeof header !== "string") return undefined;

  // Anchored, so a header like "Basic … Bearer" is not accepted as a bearer.
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || undefined;
};

/**
 * Exchanges a Magic DID for an encrypted session cookie.
 *
 * Only addresses on the `OWNER_EMAIL` allowlist get a session. Magic verifies
 * that the caller controls the mailbox it emailed a link to, but *any* mailbox
 * can be verified — so without this allowlist any visitor could sign in and hold
 * a valid admin session.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "POST")) return;

  res.setHeader("Cache-Control", "no-store");

  const { MAGIC_SECRET_KEY, MAGIC_ENCRYPTION_SECRET } = process.env;
  const allowlist = ownerEmails();

  if (!MAGIC_SECRET_KEY || !MAGIC_ENCRYPTION_SECRET || allowlist.length === 0) {
    // No allowlist configured means admin login is closed, never open.
    return res.status(503).json({ error: "Admin login is not configured" });
  }

  const did = bearerToken(req);
  if (!did) return res.status(401).json({ error: "Missing authorization token" });

  try {
    // Exchange the DID from Magic for user metadata.
    const user = await new Magic(MAGIC_SECRET_KEY).users.getMetadataByToken(did);

    if (!isOwnerEmail(user.email, allowlist)) {
      return res.status(403).json({ error: "This account is not the site owner" });
    }

    // Persist the session in an encrypted, http-only cookie.
    const token = await Iron.seal(user, MAGIC_ENCRYPTION_SECRET, Iron.defaults);
    setTokenCookie(res, token);

    return res.status(200).json({ ok: true });
  } catch (error) {
    reportError("Admin login failed", error);
    return res.status(401).json({ error: "Could not verify the login token" });
  }
}
