import { describe, expect, it } from "vitest";
import { shuffle } from "./shuffle";

describe("shuffle", () => {
  it("keeps every element, losing and inventing none", () => {
    const input = [1, 2, 3, 4, 5];
    expect([...shuffle([...input])].sort((a, b) => a - b)).toEqual(input);
  });

  it("mutates and returns the same array", () => {
    const input = [1, 2, 3];
    expect(shuffle(input)).toBe(input);
  });

  it("handles empty and single-element arrays", () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(["only"])).toEqual(["only"]);
  });

  it("does not leave holes behind (the noUncheckedIndexedAccess guard)", () => {
    const result = shuffle(["a", "b", "c", "d"]);

    expect(result).toHaveLength(4);
    expect(result.every((item) => item !== undefined)).toBe(true);
  });

  it("actually reorders for at least one seed", () => {
    const input = Array.from({ length: 20 }, (_, index) => index);
    // A single run can legitimately return the input order; a few hundred cannot.
    const reordered = Array.from({ length: 20 }, () => shuffle([...input])).some(
      (candidate) => candidate.some((value, index) => value !== index)
    );

    expect(reordered).toBe(true);
  });
});
