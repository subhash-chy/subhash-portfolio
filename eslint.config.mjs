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
      "node_modules/**",
      "public/**",
      "next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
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
    // Config files run in Node and are intentionally untyped CommonJS.
    files: ["*.config.js", "eslint.config.mjs"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
];

export default config;
