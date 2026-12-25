import { build } from "esbuild";

// Bundles the API, and the command that puts back a backup, with every dependency, so the Docker image needs no node_modules.
await build({
  entryPoints: ["src/main.ts", "src/restore.ts"],
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  sourcemap: true,
  // Some CommonJS dependencies call require(), which doesn't exist in an ES module.
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  logLevel: "info",
});
