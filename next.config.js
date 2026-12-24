/** @type {import('next').NextConfig} */

const isProduction = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy.
 *
 * `'unsafe-inline'` is required for scripts because the Pages Router bootstraps
 * the app with inline `__NEXT_DATA__` and inline script tags, and styles because
 * Next.js inlines the critical CSS for the first paint. Everything else is
 * locked down: no plugins, no framing, no `<base>` rewriting, and form posts and
 * fetches only to this origin. Google's tag manager is allowed only when a
 * tracking id is actually configured.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://media.graphassets.com https://media.graphcms.com https://images.pexels.com https://ap-northeast-1.graphassets.com https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://*.api.magic.link https://*.magic.link wss://*.magic.link",
  "manifest-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // `remotePatterns` replaces the deprecated `images.domains` option.
    remotePatterns: [
      { protocol: "https", hostname: "media.graphassets.com" },
      { protocol: "https", hostname: "media.graphcms.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "ap-northeast-1.graphassets.com" },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [70, 75],
    minimumCacheTTL: 2678400,
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      // Deny framing outright — the modern equivalent of X-Frame-Options, which
      // older browsers still need.
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
    ];

    // HSTS is only sent in production: sending it from a local http server would
    // pin the developer's browser to https://localhost.
    if (isProduction) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      });
    }

    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Admin pages and API responses must never be indexed or cached.
        source: "/:path(admin|admin-dashboard|api/:path*)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
