import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["apps/api/**/*.test.ts", "packages/**/*.test.ts"],
          environment: "node",
        },
      },
      "apps/web",
    ],
  },
});
