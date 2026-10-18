import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The admin interface, copied in from the export by `npm run build:admin`.
    // A build artefact made of minified vendor code, so linting it produces
    // thousands of findings about code nobody here wrote.
    "backend/public/**",
  ]),
]);

export default eslintConfig;
