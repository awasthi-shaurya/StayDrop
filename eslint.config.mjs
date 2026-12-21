import { createRequire } from "node:module";
import path from "node:path";

const webDir = path.join(import.meta.dirname, "apps/web");
const requireFromWeb = createRequire(path.join(webDir, "package.json"));
const { FlatCompat } = requireFromWeb("@eslint/eslintrc");

const compat = new FlatCompat({
  baseDirectory: webDir,
});

const eslintConfig = [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/dist/**",
      "**/.turbo/**",
      "**/next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default eslintConfig;
