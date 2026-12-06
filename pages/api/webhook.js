import { allowMethod, reportError } from "../../lib/api";

/**
 * GraphCMS webhook: revalidates the blog listing plus the post that changed.
 */
export default async function handler(req, res) {
  if (!allowMethod(req, res, "POST")) return;

  const secret = process.env.GRAPHCMS_WEBHOOK_TOKEN;

  // Check for a secret to confirm this is a valid request.
  if (!secret || req.query.secret !== secret) {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    await res.revalidate("/blog");

    const slug = req.body?.data?.slug ?? req.query.slug;
    if (slug) await res.revalidate(`/blog/${slug}`);

    return res.status(200).json({ revalidated: true });
  } catch (error) {
    reportError("Revalidation failed", error);
    return res.status(500).json({ message: "Error revalidating" });
  }
}
