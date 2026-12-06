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
