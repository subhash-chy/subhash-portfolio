import { describe, expect, it } from "vitest";
import { subscribersFrom } from "./subscribers";

const member = {
  id: "abc",
  email_address: "reader@example.com",
  full_name: "A Reader",
  vip: false,
  last_changed: "2024-01-01T00:00:00Z",
};

describe("subscribersFrom", () => {
  it("reads members out of a Mailchimp-shaped payload", () => {
    expect(subscribersFrom({ members: [member] })).toEqual([member]);
  });

  it("drops entries that are missing fields the table renders", () => {
    const incomplete = { id: "x", email_address: "no-date@example.com" };
    expect(subscribersFrom({ members: [member, incomplete] })).toEqual([member]);
  });

  it("drops entries whose fields have the wrong type", () => {
    const wrongTypes = {
      id: 7,
      email_address: "x@example.com",
      last_changed: "2024-01-01",
    };
    expect(subscribersFrom({ members: [wrongTypes] })).toEqual([]);
  });

  it("ignores non-string emails", () => {
    const payload = { members: [{ ...member, email_address: null }] };
    expect(subscribersFrom(payload)).toEqual([]);
  });

  it.each([null, undefined, "oops", 42, [], {}])(
    "returns an empty list for %s rather than throwing",
    (payload) => {
      expect(subscribersFrom(payload)).toEqual([]);
    }
  );

  it("returns an empty list when members is not an array", () => {
    expect(subscribersFrom({ members: "not an array" })).toEqual([]);
    expect(subscribersFrom({ members: null })).toEqual([]);
  });

  it("preserves members that carry extra Mailchimp fields", () => {
    const withExtras = { ...member, status: "subscribed", tags: [] };
    expect(subscribersFrom({ members: [withExtras] })).toEqual([withExtras]);
  });
});
