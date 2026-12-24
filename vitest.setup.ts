import "@testing-library/jest-dom/vitest";

/**
 * jsdom implements neither `CSS.supports` nor `:user-invalid`, so the code paths
 * that depend on them (form validation) must be able to *observe* their absence.
 * `supportsUserInvalid()` already guards on this; stubbing keeps the tests
 * deterministic across environments.
 */
if (typeof globalThis.CSS === "undefined") {
  Object.defineProperty(globalThis, "CSS", {
    configurable: true,
    value: { supports: () => false },
  });
}
