/**
 * Google Analytics helper.
 *
 * The ID has to be exposed to the browser, hence the `NEXT_PUBLIC_` prefix. The
 * legacy server-only name is still read so existing deployments keep working.
 */
export const GA_TRACKING_ID: string | undefined =
  process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_TRACKING_ID ||
  process.env.GOOGLE_ANALYTICS_TRACKING_ID;

export const isAnalyticsEnabled: boolean = Boolean(GA_TRACKING_ID);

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
