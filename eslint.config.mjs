import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // react-markdown overrides must destructure `node` away from DOM props.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { ignoreRestSiblings: true },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".open-next/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".workbuddy-ai/**",
    "plans/**",
    ".superpowers/**",
    ".kilo/worktrees/**",
    // Vendored third-party bundles and committed skill scripts.
    "public/diwali/vendor/**",
    "dithered-isometric-scenes/**",
    // Scratch artifacts from local registry install tests and debug dumps.
    ".tmp-registry-consumer-*/**",
    ".lint*.out",
    ".tsc*.out",
    ".page*.html",
  ]),
]);

export default eslintConfig;
