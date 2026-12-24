import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildSitemap } from "./lib/sitemap";

/**
 * Serves `/sitemap.xml` with the right content type and real edge caching.
 *
 * As a `pages/sitemap.xml.tsx` route this had to run `getServerSideProps`, which
 * meant a CMS round-trip on every crawl, no caching for the crawler, and no
 * sitemap at all while the CMS was down. Middleware can return a response body
 * directly, so the sitemap is now generated once and cached by the platform for
 * an hour (with a day of stale-while-revalidate), and the rest of the app is
 * untouched — the matcher below only claims this one path.
 */

const CACHE_CONTROL =
  "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";

export async function middleware(_req: NextRequest): Promise<NextResponse> {
  try {
    const sitemap = await buildSitemap();

    return new NextResponse(sitemap, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": CACHE_CONTROL,
      },
    });
  } catch {
    // `getPosts` already degrades to [], so this is a last resort: an empty but
    // well-formed sitemap beats a 500 for a crawler.
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
      {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=60",
        },
      }
    );
  }
}

export const config = { matcher: "/sitemap.xml" };
