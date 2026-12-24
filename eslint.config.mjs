import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import importPlugin from "eslint-plugin-import";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import globals from "globals";

/**
 * Flat ESLint config for a Next.js (pages router, TypeScript) project.
 *
 * `eslint-config-next` (15.x) only ships eslintrc-style ("legacy") shareable
 * configs, i.e. plain objects with an `extends` array and no `files` glob.
 * Spreading one of those into a flat-config array makes ESLint fall back to
 * legacy handling ("Invalid Options: Unknown options: useEslintrc, extensions")
 * or match no files at all, and adapting it with FlatCompat fails as well
 * because the config's `@rushstack/eslint-patch` module-resolution hook is not
 * supported under ESLint 9. This config therefore composes the same plugin and
 * rule set natively in flat-config form, on top of typescript-eslint's parser.
 */
const config = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "coverage/**",
      "node_modules/**",
      "public/**",
      ".agents/**",
      "next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    name: "next/recommended",
    plugins: { "@next/next": nextPlugin },
    rules: nextPlugin.flatConfig.recommended.rules,
  },
  {
    name: "next/core-web-vitals",
    rules: nextPlugin.flatConfig.coreWebVitals.rules,
  },
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
        // Type-aware linting: lets `no-unsafe-*` see the real inferred types
        // instead of treating every value as `any`.
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      import: importPlugin,
      react,
      "react-hooks": reactHooks,
      "jsx-a11y": jsxA11y,
    },
    linterOptions: {
      reportUnusedDisableDirectives: "warn",
    },
    settings: {
      react: { version: "detect" },
      "import/resolver": {
        node: { extensions: [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"] },
      },
    },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...reactHooks.configs.recommended.rules,

      // Next.js ships its own JSX transform, so React need not be in scope.
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/no-unknown-property": "off",
      "react/jsx-no-target-blank": "off",
      "import/no-anonymous-default-export": "warn",

      // Part of the strict-TS baseline: an `any` that leaks in from a
      // dependency is as dangerous as one written by hand.
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      // Flags any use of an API whose declaration carries `@deprecated`, the
      // same signal the editor shows as a strikethrough.
      "@typescript-eslint/no-deprecated": "error",
      // TypeScript already enforces unused symbols, including type-only ones.
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // eslint-config-next enables this explicit a11y subset (rather than all
      // of jsx-a11y's recommended rules), so both configs stay in sync.
      "jsx-a11y/alt-text": [
        "warn",
        { elements: ["img"], img: ["Image"] },
      ],
      "jsx-a11y/aria-props": "warn",
      "jsx-a11y/aria-proptypes": "warn",
      "jsx-a11y/aria-unsupported-elements": "warn",
      "jsx-a11y/role-has-required-aria-props": "warn",
      "jsx-a11y/role-supports-aria-props": "warn",
    },
  },
  {
    // Next.js only declares an async `GetServerSideProps`, so a handler that
    // returns a plain object must still be `async` — no `await` is required.
    files: ["pages/**/*.tsx"],
    rules: {
      "@typescript-eslint/require-await": "off",
    },
  },
  {
    // Test files: the rules about application code are relaxed a little, because
    // a test double is deliberately not production-shaped.
    files: ["**/*.test.ts", "**/*.test.tsx", "vitest.setup.ts"],
    rules: {
      // A test double for `NextApiResponse` is intentionally cast through `never`.
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    // Config files run in Node and are intentionally untyped CommonJS, and are
    // outside the tsconfig program, so type-aware rules cannot apply to them.
    files: ["*.config.js", "*.config.mjs", "*.config.mts", "eslint.config.mjs"],
    ...tseslint.configs.disableTypeChecked,
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      "@typescript-eslint/no-require-imports": "off",
    },
  },
];

export default config;
