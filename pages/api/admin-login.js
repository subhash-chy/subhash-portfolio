import { Magic } from "@magic-sdk/admin";
import Iron from "@hapi/iron";
import { setTokenCookie } from "../../lib/cookie";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { MAGIC_SECRET_KEY, MAGIC_ENCRYPTION_SECRET } = process.env;

  if (!MAGIC_SECRET_KEY || !MAGIC_ENCRYPTION_SECRET) {
    return res.status(503).json({ error: "Admin login is not configured" });
  }

  try {
    const did = req.headers.authorization?.split("Bearer").pop()?.trim();

    if (!did) return res.status(401).json({ error: "Missing authorization token" });

    // Exchange the DID from Magic for user metadata.
    const magic = new Magic(MAGIC_SECRET_KEY);
    const user = await magic.users.getMetadataByToken(did);

    // Persist the session in an encrypted, http-only cookie.
    const token = await Iron.seal(user, MAGIC_ENCRYPTION_SECRET, Iron.defaults);
    setTokenCookie(res, token);

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Admin login failed:", error);
    return res.status(401).json({ error: "Could not verify the login token" });
  }
}
