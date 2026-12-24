import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/**
 * Vitest replaces "no tests at all" for the pure modules in `lib/` and `utils/`.
 *
 * The `@/`-less path alias mirrors `tsconfig.json`'s `baseUrl`, so the same
 * relative imports resolve in tests as in the app. `environment: "jsdom"` covers
 * the DOM-touching helpers (`lib/form-validation.ts`) without a separate config.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules/**", ".next/**", ".agents/**"],
    setupFiles: ["./vitest.setup.ts"],
    // The app's modules read environment variables at import time; tests set
    // what they need per case instead of inheriting the developer's `.env.local`.
    env: { TZ: "UTC" },
    coverage: {
      provider: "v8",
      include: ["lib/**", "utils/**", "constants/**"],
      exclude: ["**/*.test.*"],
    },
  },
});
