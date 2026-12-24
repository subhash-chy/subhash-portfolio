import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod } from "../../lib/api";
import { readOwnerSession } from "../../lib/admin-auth";
import type { SessionUser } from "../../lib/session";

/**
 * Who is signed in, if that person is the site owner.
 *
 * A session that unseals but belongs to a different address is treated as no
 * session at all: this route used to return any valid seal, and the browser
 * decided whether the visitor was the owner by comparing against a
 * `NEXT_PUBLIC_` variable that shipped in the client bundle.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SessionUser | { error: string }>
) {
  if (!allowMethod(req, res, "GET")) return;

  res.setHeader("Cache-Control", "no-store");

  const user = await readOwnerSession(req);

  if (!user) return res.status(401).json({ error: "Not signed in" });

  return res.status(200).json(user);
}
