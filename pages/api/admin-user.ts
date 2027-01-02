import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod } from "../../lib/api";
import { adminSessionFrom } from "../../lib/admin-auth";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "GET")) return;

  const user = await adminSessionFrom(req);

  if (!user) return res.status(401).json({ error: "Session is no longer valid" });

  res.setHeader("Cache-Control", "no-store");
  return res.json(user);
}
