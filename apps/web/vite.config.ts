import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { logos } from "./logos-plugin.js";

const API_URL = "http://localhost:3000";

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    logos(),
  ],
  // favicons, PWA icons and the manifest are shared with the landing site later on
  publicDir: "../../public",
  server: {
    port: 5173,
    proxy: {
      "/api": { target: API_URL, ws: true },
      "/health": API_URL,
    },
  },
  test: {
    name: "web",
    environment: "jsdom",
    setupFiles: "./src/testing/setup.ts",
    testTimeout: 20_000,
    maxWorkers: "50%",
  },
});
