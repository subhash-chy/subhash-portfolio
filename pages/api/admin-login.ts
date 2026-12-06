import type { NextApiRequest, NextApiResponse } from "next";
import { Magic } from "@magic-sdk/admin";
import Iron from "@hapi/iron";
import { allowMethod, reportError } from "../../lib/api";
import { setTokenCookie } from "../../lib/cookie";

const bearerToken = (req: NextApiRequest): string | undefined =>
  req.headers.authorization?.split("Bearer").pop()?.trim();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "POST")) return;

  const { MAGIC_SECRET_KEY, MAGIC_ENCRYPTION_SECRET } = process.env;

  if (!MAGIC_SECRET_KEY || !MAGIC_ENCRYPTION_SECRET) {
    return res.status(503).json({ error: "Admin login is not configured" });
  }

  const did = bearerToken(req);
  if (!did) return res.status(401).json({ error: "Missing authorization token" });

  try {
    // Exchange the DID from Magic for user metadata.
    const user = await new Magic(MAGIC_SECRET_KEY).users.getMetadataByToken(did);

    // Persist the session in an encrypted, http-only cookie.
    const token = await Iron.seal(user, MAGIC_ENCRYPTION_SECRET, Iron.defaults);
    setTokenCookie(res, token);

    return res.status(200).json({ ok: true });
  } catch (error) {
    reportError("Admin login failed", error);
    return res.status(401).json({ error: "Could not verify the login token" });
  }
}
