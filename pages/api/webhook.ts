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
 * GraphCMS webhook: revalidates the blog listing plus the post that changed.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!allowMethod(req, res, "POST")) return;

  const secret = process.env.GRAPHCMS_WEBHOOK_TOKEN;
  const provided = req.query.secret;

  // Check for a secret to confirm this is a valid request.
  if (!secret || provided !== secret) {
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
