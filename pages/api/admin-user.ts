import type { NextApiRequest, NextApiResponse } from "next";
import Iron from "@hapi/iron";
import { allowMethod } from "../../lib/api";
import { getAuthToken } from "../../lib/cookie";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "GET")) return;

  const token = getAuthToken(req.cookies);
  const secret = process.env.MAGIC_ENCRYPTION_SECRET;

  if (!token || !secret) return res.status(401).json({ error: "Not signed in" });

  try {
    const user = await Iron.unseal(token, secret, Iron.defaults);

    res.setHeader("Cache-Control", "no-store");
    return res.json(user);
  } catch {
    return res.status(401).json({ error: "Session is no longer valid" });
  }
}
