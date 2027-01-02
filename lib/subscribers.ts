import type { Subscriber } from "../types/domain";

/**
 * Runtime guards for subscriber payloads.
 *
 * Both the `/api/subscribers` route and the dashboard hook receive JSON from
 * outside the type system (a Mailchimp response, then its Next.js proxy), so
 * the data is narrowed here instead of being asserted at either call site.
 */

/** Accepts only the fields the dashboard table renders. */
const isSubscriber = (value: unknown): value is Subscriber =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "id") === "string" &&
  typeof Reflect.get(value, "email_address") === "string" &&
  typeof Reflect.get(value, "last_changed") === "string";

/** Reads `members` out of an unverified payload, keeping usable entries only. */
export const subscribersFrom = (payload: unknown): Subscriber[] => {
  if (typeof payload !== "object" || payload === null) return [];

  const members: unknown = Reflect.get(payload, "members");
  return Array.isArray(members) ? members.filter(isSubscriber) : [];
};

/**
 * Reads only the audience size out of an unverified Mailchimp payload. The
 * public count endpoint serves this to every visitor, so no member data may
 * travel with it.
 */
export const totalItemsFrom = (payload: unknown): number | null => {
  if (typeof payload !== "object" || payload === null) return null;

  const total: unknown = Reflect.get(payload, "total_items");
  return typeof total === "number" && Number.isFinite(total) ? total : null;
};
