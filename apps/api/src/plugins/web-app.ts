import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { WorkspaceService } from "../modules/workspace/workspace.service.js";
import { brandedManifest, brandedPage } from "./branded-page.js";

// Programs look under /.well-known for a sign-in of their own, which isn't there.
const API_PREFIXES = ["/api", "/health", "/.well-known"];

// Phones and push messages ask for these by name.
const ICONS = ["/icon-192.png", "/apple-touch-icon.png", "/favicon.ico"];

interface WebAppOptions {
  root: string;
  appUrl: string;
  workspace: Pick<WorkspaceService, "get" | "readImage">;
}

function isApiRequest(url: string) {
  return API_PREFIXES.some((prefix) => url === prefix || url.startsWith(`${prefix}/`));
}

function setCacheHeaders(reply: FastifyReply, path: string) {
  // Vite fingerprints everything in assets/, so those files never change.
  if (path.includes("/assets/") || path.includes("\\assets\\")) {
    reply.header("Cache-Control", "public, max-age=31536000, immutable");
    return;
  }
  reply.header("Cache-Control", "no-cache");
}

export async function registerWebApp(
  app: FastifyInstance,
  { root, appUrl, workspace }: WebAppOptions,
) {
  await app.register(fastifyStatic, {
    root,
    index: false,
    cacheControl: false,
    setHeaders: setCacheHeaders,
  });
  const html = await readFile(join(root, "index.html"), "utf8");

  async function sendPage(_request: FastifyRequest, reply: FastifyReply) {
    const page = brandedPage(html, await workspace.get(), appUrl);
    return reply.header("Cache-Control", "no-cache").type("text/html; charset=utf-8").send(page);
  }

  app.get("/", sendPage);
  app.get("/index.html", sendPage);

  app.get("/site.webmanifest", async (_request, reply) => {
    const manifest = await readFile(join(root, "site.webmanifest"), "utf8");
    return reply
      .header("Cache-Control", "no-cache")
      .type("application/manifest+json")
      .send(JSON.stringify(brandedManifest(manifest, await workspace.get())));
  });

  for (const path of ICONS) {
    app.get(path, async (_request, reply) => {
      const icon = await workspace.readImage("icon");
      if (!icon) {
        return reply.sendFile(path.slice(1));
      }
      return reply.header("Cache-Control", "no-cache").type("image/png").send(icon);
    });
  }

  // Client-side routes like /inbox have no file on disk, so they get the SPA entry point.
  app.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
    if (request.method !== "GET" || isApiRequest(request.url)) {
      return reply.code(404).send({ error: "Not Found" });
    }
    return sendPage(request, reply);
  });
}
