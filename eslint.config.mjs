import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Architecture boundary: simulation rules and scenario data stay framework-free so they can
    // run in tests, on the server or in a worker. See README.md.
    files: ["src/domain/**/*.ts", "src/scenarios/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["react", "react-dom", "react/*", "next", "next/*"], message: "Domain and scenario code must not depend on React or Next.js." },
            { group: ["@/ui/*", "@/app/*", "**/ui/*", "**/app/*"], message: "Domain and scenario code must not import UI code." },
          ],
        },
      ],
      "no-restricted-globals": ["error", "window", "document", "localStorage", "fetch", "navigator"],
    },
  },
  {
    files: ["src/domain/**/*.ts"],
    ignores: ["src/domain/**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/scenarios/*", "**/scenarios/*", "react", "react/*", "next", "next/*", "@/ui/*", "@/app/*"], message: "The engine must not depend on specific scenarios, React, Next.js or UI." }] },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/vendor/**"]),
]);

export default eslintConfig;
