import { createHash, timingSafeEqual } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";

const slugFrom = (
  query: NextApiRequest["query"],
  body: unknown
): string | undefined => {
  if (typeof body === "object" && body !== null && "data" in body) {
    const data: unknown = Reflect.get(body, "data");
    if (typeof data === "object" && data !== null && "slug" in data) {
      const slug: unknown = Reflect.get(data, "slug");
      if (typeof slug === "string") return slug;
    }
  }

  const { slug } = query;
  return typeof slug === "string" ? slug : undefined;
};

/**
 * Timing-safe string comparison: both sides are hashed to a fixed length
 * first, so neither the length nor the contents of the secret leak through
 * comparison time.
 */
const secretsMatch = (expected: string, provided: string): boolean => {
  const expectedHash = createHash("sha256").update(expected).digest();
  const providedHash = createHash("sha256").update(provided).digest();
  return timingSafeEqual(expectedHash, providedHash);
};

/**
 * GraphCMS webhook: revalidates the blog listing plus the post that changed.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "POST")) return;

  const secret = process.env.GRAPHCMS_WEBHOOK_TOKEN;
  const header = req.headers["x-webhook-secret"];
  const query = req.query.secret;
  const provided =
    typeof header === "string" ? header : Array.isArray(header) ? header[0] : query;

  // Check for a secret to confirm this is a valid request. The token is
  // accepted from the `x-webhook-secret` header (preferred — query params end
  // up in logs) or from `?secret=` for webhooks configured before headers
  // were supported.
  if (
    !secret ||
    typeof provided !== "string" ||
    !secretsMatch(secret, provided)
  ) {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    await res.revalidate("/blog");

    const slug = slugFrom(req.query, req.body);
    if (slug) await res.revalidate(`/blog/${slug}`);

    return res.status(200).json({ revalidated: true });
  } catch (error) {
    reportError("Revalidation failed", error);
    return res.status(500).json({ message: "Error revalidating" });
  }
}
