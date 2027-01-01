import type { GetServerSideProps } from "next";
import { getPosts } from "../data/blog/blog_data";
import { escapeXml } from "../lib/escape";
import { SITE_URL } from "../lib/site";
import { toW3CDatetime } from "../lib/w3c-datetime";

const STATIC_ROUTES = ["/", "/blog", "/about", "/contact", "/my-projects"];

interface UrlEntry {
  loc: string;
  /**
   * Optional: a valid W3C Datetime string, or omitted entirely — static routes
   * carry no last-modified date, and URLs without a reliable content date must
   * not get a fabricated one.
   */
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

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const posts = await getPosts();

  const staticEntries = STATIC_ROUTES.map((route) =>
    toUrlEntry({
      loc: `${SITE_URL}${route === "/" ? "" : route}`,
      changefreq: route === "/" ? "monthly" : "weekly",
      priority: route === "/" ? 1 : 0.7,
    })
  ).join("");

  const postEntries = posts
    .map(({ node }) =>
      toUrlEntry({
        loc: `${SITE_URL}/blog/${node.slug}`,
        // Normalize the CMS content timestamp to a valid W3C Datetime. An
        // untrustworthy `updatedAt` falls back to the (normalized) creation
        // date; when neither is valid, `lastmod` is undefined and the
        // `<lastmod>` element is omitted rather than emitting an invalid date
        // or a build-time stamp.
        lastmod: toW3CDatetime(node.updatedAt) ?? toW3CDatetime(node.createdAt),
        changefreq: "daily",
        priority: 0.9,
      })
    )
    .join("");

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticEntries}${postEntries}
</urlset>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.end(sitemap);

  return { props: {} };
};

export default function Sitemap() {
  return null;
}
