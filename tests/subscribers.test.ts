import { describe, expect, it } from "vitest";

import { subscribersFrom, totalItemsFrom } from "../lib/subscribers";

describe("totalItemsFrom", () => {
  it("reads the audience size from a Mailchimp payload", () => {
    expect(
      totalItemsFrom({ total_items: 42, members: [], _links: {} })
    ).toBe(42);
    expect(totalItemsFrom({ total_items: 0, members: [] })).toBe(0);
  });

  it("returns null for anything that is not a finite number", () => {
    expect(totalItemsFrom({ total_items: "42" })).toBeNull();
    expect(totalItemsFrom({ total_items: Number.NaN })).toBeNull();
    expect(totalItemsFrom({})).toBeNull();
    expect(totalItemsFrom(null)).toBeNull();
    expect(totalItemsFrom("42")).toBeNull();
    expect(totalItemsFrom(undefined)).toBeNull();
  });
});

describe("subscribersFrom", () => {
  it("keeps only entries with the fields the dashboard renders", () => {
    const payload = {
      members: [
        {
          id: "abc",
          email_address: "reader@example.com",
          full_name: "Reader",
          vip: false,
          last_changed: "2027-01-01T00:00:00Z",
        },
        { id: "incomplete" },
        "not-an-object",
      ],
    };

    expect(subscribersFrom(payload)).toHaveLength(1);
  });

  it("returns an empty list for malformed payloads", () => {
    expect(subscribersFrom(null)).toEqual([]);
    expect(subscribersFrom({})).toEqual([]);
    expect(subscribersFrom({ members: "all" })).toEqual([]);
  });
});
