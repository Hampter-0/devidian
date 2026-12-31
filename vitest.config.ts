import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["apps/api/**/*.test.ts", "packages/**/*.test.ts"],
          environment: "node",
          // API tests start an in-memory Postgres (PGlite) and hash passwords with scrypt, which is
          // slow on purpose; with all test files running in parallel a test can take well over 20s.
          testTimeout: 60_000,
          hookTimeout: 60_000,
          expect: { poll: { timeout: 10_000 } },
          // Each file runs its own in-memory Postgres; one worker per core can run out of memory.
          // apps/web uses the same limit, as Vitest requires when projects run together.
          maxWorkers: "50%",
        },
      },
      "apps/web",
    ],
  },
});
