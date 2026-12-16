import js from "@eslint/js";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
  { ignores: [".next/**", "node_modules/**", "coverage/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, React: "readonly" },
    },
    plugins: { react, "react-hooks": reactHooks },
    rules: {
      // Mark identifiers used in JSX as used (otherwise every <Component /> import looks unused).
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "off",
      // The two rules that catch real React bugs.
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "prefer-const": "warn",
    },
  },
  {
    files: ["tests/**/*.{js,jsx}"],
    languageOptions: { globals: { ...globals.node, ...globals.browser, describe: "readonly", it: "readonly", test: "readonly", expect: "readonly", vi: "readonly", beforeEach: "readonly", afterEach: "readonly", beforeAll: "readonly", afterAll: "readonly" } },
    rules: { "no-console": "off" },
  },
  {
    // Playwright fixtures call a function named `use`, which the React hooks rule mistakes for a hook.
    files: ["tests/e2e/**/*.js", "playwright.config.js"],
    rules: { "react-hooks/rules-of-hooks": "off", "react-hooks/exhaustive-deps": "off" },
  },
];
