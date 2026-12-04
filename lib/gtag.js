/**
 * Google Analytics helper.
 *
 * The ID has to be exposed to the browser, hence the `NEXT_PUBLIC_` prefix. The
 * legacy server-only name is still read so existing deployments keep working.
 */
export const GA_TRACKING_ID =
  process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_TRACKING_ID ||
  process.env.GOOGLE_ANALYTICS_TRACKING_ID;

export const isAnalyticsEnabled = Boolean(GA_TRACKING_ID);

const canTrack = () =>
  isAnalyticsEnabled &&
  typeof window !== "undefined" &&
  typeof window.gtag === "function";

// https://developers.google.com/analytics/devguides/collection/gtagjs/pages
export const pageview = (url) => {
  if (!canTrack()) return;
  window.gtag("config", GA_TRACKING_ID, { page_path: url });
};

// https://developers.google.com/analytics/devguides/collection/gtagjs/events
export const event = ({ action, category, label, value }) => {
  if (!canTrack()) return;
  window.gtag("event", action, {
    event_category: category,
    event_label: label,
    value,
  });
};
