import { createHash, timingSafeEqual } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";

/**
 * Compares the supplied secret in constant time.
 *
 * A plain `!==` returns as soon as two characters differ, which leaks the secret
 * one character at a time to anyone able to time the endpoint. Both values are
 * hashed first so `timingSafeEqual` always receives two 32-byte buffers: a
 * wrong-length guess then behaves exactly like a wrong value, instead of
 * throwing or returning early.
 */
export const isValidSecret = (
  provided: string | undefined,
  expected: string
): boolean => {
  if (!provided || !expected) return false;

  const digest = (value: string): Buffer =>
    createHash("sha256").update(value, "utf8").digest();

  return timingSafeEqual(digest(provided), digest(expected));
};

/**
 * Reads the shared secret from the `Authorization` header, or (for CMS setups
 * that cannot set headers) from the query string.
 *
 * The header is preferred: a secret in the URL is written to every access log
 * between the CMS and this app.
 */
const providedSecret = (req: NextApiRequest): string | undefined => {
  const authorization = req.headers.authorization;
  if (typeof authorization === "string") {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    const token = match?.[1]?.trim();
    if (token) return token;
  }

  const { secret } = req.query;
  return typeof secret === "string" ? secret : undefined;
};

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

  // Check for a secret to confirm this is a valid request.
  if (!secret || !isValidSecret(providedSecret(req), secret)) {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    await res.revalidate("/blog");

    const slug = slugFrom(req.query, req.body);
    // The slug becomes part of a path, so keep it to the characters a post slug
    // can actually contain — `../` must not reach `revalidate`.
    if (slug && /^[\w-]+$/.test(slug)) await res.revalidate(`/blog/${slug}`);

    return res.status(200).json({ revalidated: true });
  } catch (error) {
    reportError("Revalidation failed", error);
    return res.status(500).json({ message: "Error revalidating" });
  }
}
