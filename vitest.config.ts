import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      react: path.resolve(import.meta.dirname, "apps/web/node_modules/react"),
      "react-dom": path.resolve(import.meta.dirname, "apps/web/node_modules/react-dom"),
      "lucide-react": path.resolve(import.meta.dirname, "apps/web/node_modules/lucide-react"),
      motion: path.resolve(import.meta.dirname, "apps/web/node_modules/motion"),
      "radix-ui": path.resolve(import.meta.dirname, "apps/web/node_modules/radix-ui"),
      "class-variance-authority": path.resolve(
        import.meta.dirname,
        "apps/web/node_modules/class-variance-authority",
      ),
      clsx: path.resolve(import.meta.dirname, "apps/web/node_modules/clsx"),
      "tailwind-merge": path.resolve(import.meta.dirname, "apps/web/node_modules/tailwind-merge"),
      "@supabase/ssr": path.resolve(import.meta.dirname, "apps/web/node_modules/@supabase/ssr"),
      "next/navigation": path.resolve(import.meta.dirname, "apps/web/node_modules/next/navigation.js"),
      "next/link": path.resolve(import.meta.dirname, "apps/web/node_modules/next/link.js"),
      "@": path.resolve(import.meta.dirname, "apps/web/src"),
      "@staydrop/contracts": path.resolve(import.meta.dirname, "packages/contracts/src"),
      "@staydrop/api-client": path.resolve(import.meta.dirname, "packages/api-client/src"),
      "@staydrop/ui": path.resolve(import.meta.dirname, "packages/ui/src"),
      "@staydrop/i18n": path.resolve(import.meta.dirname, "packages/i18n/src"),
      "@staydrop/config": path.resolve(import.meta.dirname, "packages/config/src"),
      "@staydrop/testkit": path.resolve(import.meta.dirname, "packages/testkit/src"),
    },
  },
  test: {
    environment: "jsdom",
    include: [
      "tests/unit/provider-retry-and-idempotency.test.ts",
      "tests/unit/freshness-and-availability.test.ts",
      "tests/unit/money-and-savings.test.ts",
      "tests/unit/date-occupancy-and-timezone.test.ts",
      "tests/unit/consent-and-lifecycle.test.ts",
      "tests/unit/comparison-rule-matrix.test.ts",
      "tests/unit/alert-threshold-and-deduplication.test.ts",
    ],
  },
});
