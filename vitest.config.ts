import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["apps/api/**/*.test.ts", "packages/**/*.test.ts"],
          environment: "node",
          // API tests start an in-memory Postgres (PGlite), which takes a few seconds on first load.
          testTimeout: 20_000,
          hookTimeout: 20_000,
        },
      },
      "apps/web",
    ],
  },
});
