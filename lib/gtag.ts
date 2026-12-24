/**
 * Google Analytics helper.
 *
 * The ID has to be exposed to the browser, hence the `NEXT_PUBLIC_` prefix. The
 * legacy server-only name is still read so existing deployments keep working.
 */

/**
 * A GA4 measurement id (`G-…`) or a legacy UA property (`UA-…`).
 *
 * The value is interpolated into an inline `<script>` in `pages/_app.tsx`, so it
 * is validated rather than trusted: anything outside this pattern (a stray
 * quote would be enough to break out of the string literal) disables analytics
 * instead of being injected into the page.
 */
const TRACKING_ID_PATTERN = /^(G|UA|GT|AW)-[A-Z0-9-]{4,}$/i;

const configuredId =
  process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_TRACKING_ID ||
  process.env.GOOGLE_ANALYTICS_TRACKING_ID;

export const GA_TRACKING_ID: string | undefined =
  configuredId && TRACKING_ID_PATTERN.test(configuredId.trim())
    ? configuredId.trim()
    : undefined;

export const isAnalyticsEnabled: boolean = Boolean(GA_TRACKING_ID);

/**
 * The gtag bootstrap, as a script body.
 *
 * `JSON.stringify` (rather than `'${id}'`) is what makes the interpolation safe:
 * it emits a complete, correctly escaped JavaScript string literal, so no
 * configuration value can terminate the statement it is embedded in.
 */
export const gtagInitScript = (trackingId: string): string => `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(trackingId)});
`;

/** The `gtag` command queue the Google script installs on `window`. */
type Gtag = (
  command: "config" | "event" | "js",
  target: string | Date,
  params?: Record<string, unknown>
) => void;

declare global {
  interface Window {
    gtag?: Gtag;
  }
}

const canTrack = (): boolean =>
  isAnalyticsEnabled &&
  typeof window !== "undefined" &&
  typeof window.gtag === "function";

// https://developers.google.com/analytics/devguides/collection/gtagjs/pages
export const pageview = (url: string): void => {
  if (!canTrack() || !GA_TRACKING_ID) return;
  window.gtag?.("config", GA_TRACKING_ID, { page_path: url });
};
