import { getPosts } from "../data/blog/blog_data";
import { escapeXml } from "./escape";
import { toIsoString } from "./date";
import { SITE_URL } from "./site";

/**
 * Builds the sitemap XML from the static routes plus every published post.
 *
 * Kept out of the Next.js route layer so it can be unit-tested directly: the
 * escaping and the date normalisation are the parts that used to produce invalid
 * output, and neither needs a server to check.
 */

const STATIC_ROUTES = ["/", "/blog", "/about", "/contact", "/my-projects"];

interface UrlEntry {
  loc: string;
  /** W3C Datetime; omitted for routes that carry no last-modified date. */
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly";
  priority?: number;
}

const toUrlEntry = ({
  loc,
  lastmod,
  changefreq = "monthly",
  priority = 0.7,
}: UrlEntry): string => `
  <url>
    <loc>${escapeXml(loc)}</loc>
    ${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ""}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;

export const buildSitemap = async (): Promise<string> => {
  const posts = await getPosts();

  const staticEntries = STATIC_ROUTES.map((route) =>
    toUrlEntry({
      loc: `${SITE_URL}${route === "/" ? "" : route}`,
      changefreq: route === "/" ? "monthly" : "weekly",
      priority: route === "/" ? 1 : 0.7,
    })
  ).join("");

  const postEntries = posts
    .map(({ node }) => {
      // Sitemaps require a W3C Datetime. The CMS returns whatever the field
      // holds (offsets, bare dates, occasionally junk), so it is normalised
      // through `toIsoString` and dropped when it cannot be parsed — emitting
      // the raw value produced XML that crawlers reject.
      const lastmod = toIsoString(node.updatedAt) ?? toIsoString(node.createdAt);

      return toUrlEntry({
        loc: `${SITE_URL}/blog/${node.slug}`,
        ...(lastmod ? { lastmod } : {}),
        changefreq: "daily",
        priority: 0.9,
      });
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticEntries}${postEntries}
</urlset>`;
};
