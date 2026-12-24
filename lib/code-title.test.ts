import { describe, expect, it } from "vitest";
import { hasExplicitTitle, isFenceFlag, parseCodeTitle } from "./code-title";

describe("parseCodeTitle", () => {
  it("reads the value out of an explicit title=…", () => {
    expect(parseCodeTitle('title="app.js"')).toBe("app.js");
  });

  it("accepts a bare filename", () => {
    expect(parseCodeTitle("app.js")).toBe("app.js");
  });

  it("returns an empty string for missing meta", () => {
    expect(parseCodeTitle()).toBe("");
    expect(parseCodeTitle("   ")).toBe("");
  });

  it("keeps spaces inside an explicit title", () => {
    expect(parseCodeTitle('title="my file.js"')).toBe("my file.js");
  });
});

describe("isFenceFlag", () => {
  it.each(["showLineNumbers", "showLineNumbers=true", "highlight=", "copyable"])(
    "treats %s as a flag, not a filename",
    (meta) => {
      expect(isFenceFlag(meta)).toBe(true);
    }
  );

  it("treats a filename as a filename", () => {
    expect(isFenceFlag("app.js")).toBe(false);
  });
});

describe("hasExplicitTitle", () => {
  it("detects the title=… form", () => {
    expect(hasExplicitTitle('title="app.js"')).toBe(true);
  });

  it("is false for a bare value", () => {
    expect(hasExplicitTitle("app.js")).toBe(false);
  });
});
