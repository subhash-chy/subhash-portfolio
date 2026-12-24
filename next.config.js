/** @type {import('next').NextConfig} */

const isProduction = process.env.NODE_ENV === "production";

/**
 * True only for a real deployment, not for `npm run build && npm start` on a
 * laptop. Vercel sets `VERCEL`; nothing else does.
 *
 * This distinction matters for two headers that are correct in production but
 * break local development:
 *
 *   - Clickjacking protection (`frame-ancestors 'none'`, `X-Frame-Options:
 *     DENY`) blocks *every* embedder, including the preview pane of any editor
 *     or cloud workspace that renders the app in an iframe. With those headers
 *     on, a local dev server renders nothing at all in such a pane.
 *   - `Strict-Transport-Security` is meaningless over plain HTTP and would pin
 *     a developer's browser to https://localhost.
 */
const isDeployed = isProduction && Boolean(process.env.VERCEL);

/**
 * Content-Security-Policy.
 *
 * Every relaxation below is required by something in this app, and each was
 * verified by breaking the site when it was missing:
 *
 *   - `'unsafe-eval'` in `script-src`. Two dependencies compile JavaScript in
 *     the browser: Next.js's own dev tooling (webpack's devtool and
 *     react-refresh emit `eval()`) and `next-mdx-remote`'s `<MDXRemote>`, which
 *     rehydrates compiled markdown with `new Function(...)`
 *     (node_modules/next-mdx-remote/dist/index.js). Without this directive the
 *     dev server renders a blank page, and every /blog/<slug> page dies with
 *     "Application error: a client-side exception has occurred".
 *   - `'unsafe-inline'` is required because the Pages Router bootstraps the app
 *     with inline `__NEXT_DATA__` and inline script tags, and because Next.js
 *     inlines the critical CSS for the first paint.
 *
 * `upgrade-insecure-requests` is deliberately *not* set. It rewrites every
 * http:// subresource to https://, which breaks a plain-HTTP local server
 * (there is no https://localhost to answer). On a real deployment HSTS plus
 * the host's own HTTP->HTTPS redirect already enforce this, so the directive
 * bought nothing and cost local development.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://media.graphassets.com https://media.graphcms.com https://images.pexels.com https://ap-northeast-1.graphassets.com https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://*.api.magic.link https://*.magic.link wss://*.magic.link",
  "manifest-src 'self'",
  // Only a deployed site refuses to be framed; a local one must be embeddable.
  isDeployed ? "frame-ancestors 'none'" : "frame-ancestors *",
]
  .filter(Boolean)
  .join("; ");

/** Dev-only additions: HMR needs a websocket, and localhost is not HTTPS. */
const devConnectSrc = isProduction ? "" : " ws: wss:";

const csp = devConnectSrc
  ? contentSecurityPolicy.replace(
      "connect-src 'self'",
      `connect-src 'self'${devConnectSrc}`
    )
  : contentSecurityPolicy;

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
      { key: "Content-Security-Policy", value: csp },
    ];

    // Clickjacking protection and HSTS are only sent by a real deployment. Both
    // block the local development workflow (see `isDeployed` above).
    if (isDeployed) {
      securityHeaders.push(
        { key: "X-Frame-Options", value: "DENY" },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        }
      );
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
