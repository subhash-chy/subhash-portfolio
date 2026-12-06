export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed" });
  }

  const secret = process.env.GRAPHCMS_WEBHOOK_TOKEN;

  // Check for a secret to confirm this is a valid request.
  if (!secret || req.query.secret !== secret) {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    // Revalidate the blog listing and the post that changed (if provided).
    await res.revalidate("/blog");

    const slug = req.body?.data?.slug ?? req.query.slug;
    if (slug) await res.revalidate(`/blog/${slug}`);

    return res.status(200).json({ revalidated: true });
  } catch (error) {
    console.error("Revalidation failed:", error);
    return res.status(500).json({ message: "Error revalidating" });
  }
}
