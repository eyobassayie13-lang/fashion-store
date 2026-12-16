import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Next.js guards server modules with "server-only"; in tests they run in Node directly.
      "server-only": path.resolve(import.meta.dirname, "tests/support/empty.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    // Integration tests share one database; run files one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      // Integration tests use a separate database (never the development one).
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://fashion:fashion_dev_password@localhost:5434/fashion_store_test?schema=public",
      PAYMENTS_MOCK_ENABLED: "true",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    },
  },
});
