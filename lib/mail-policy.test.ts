import { describe, expect, it } from "vitest";
import { mailIntent, parseRecipients } from "./mail-policy";

describe("parseRecipients", () => {
  it("splits and trims a comma-separated list", () => {
    expect(parseRecipients("a@example.com, b@example.com")).toEqual([
      "a@example.com",
      "b@example.com",
    ]);
  });

  it("drops empty entries", () => {
    expect(parseRecipients("a@example.com,, ,")).toEqual(["a@example.com"]);
  });

  it("returns an empty list when the field is missing", () => {
    expect(parseRecipients(undefined)).toEqual([]);
    expect(parseRecipients("")).toEqual([]);
  });
});

describe("mailIntent", () => {
  it("treats a named single recipient as the contact form", () => {
    expect(mailIntent("A Visitor", ["visitor@example.com"])).toEqual({
      kind: "contact",
    });
  });

  it("treats a named sender with no address as the contact form", () => {
    // The contact form always has a visitor name; the recipient is fixed by the
    // route, so it cannot be steered by the caller.
    expect(mailIntent("A Visitor", [])).toEqual({ kind: "contact" });
  });

  it("treats multiple recipients as a broadcast", () => {
    const recipients = ["a@example.com", "b@example.com"];
    expect(mailIntent("A Visitor", recipients)).toEqual({
      kind: "broadcast",
      recipients,
    });
  });

  it("treats a missing name as a broadcast", () => {
    const recipients = ["victim@example.com"];
    expect(mailIntent(undefined, recipients)).toEqual({
      kind: "broadcast",
      recipients,
    });
  });

  it("treats a blank name as a broadcast", () => {
    expect(mailIntent("   ", ["victim@example.com"]).kind).toBe("broadcast");
  });

  it("treats an empty name as a broadcast", () => {
    expect(mailIntent("", ["victim@example.com"]).kind).toBe("broadcast");
  });

  it("never lets a caller-supplied list take the public contact path", () => {
    // The exact shape an attacker would send to use this endpoint as a relay.
    const attack = ["victim1@example.com", "victim2@example.com", "victim3@example.com"];

    expect(mailIntent("Website contact", attack).kind).toBe("broadcast");
    expect(mailIntent(undefined, attack).kind).toBe("broadcast");
    expect(mailIntent("", attack).kind).toBe("broadcast");
  });
});
