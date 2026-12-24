import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod } from "../../lib/api";
import { clearTokenCookie } from "../../lib/cookie";

/**
 * Signs the admin out by expiring the session cookies.
 *
 * The cookies are http-only, so the browser cannot remove them on its own; this
 * endpoint is the only way to end a session before it times out.
 */
export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ ok: true } | { error: string }>
) {
  if (!allowMethod(req, res, "POST")) return;

  res.setHeader("Cache-Control", "no-store");
  clearTokenCookie(res);

  return res.status(200).json({ ok: true });
}
