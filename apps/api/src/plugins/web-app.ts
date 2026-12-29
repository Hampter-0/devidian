import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

// Programs look under /.well-known for a sign-in of their own, which isn't there.
const API_PREFIXES = ["/api", "/health", "/.well-known"];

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

export async function registerWebApp(app: FastifyInstance, root: string) {
  await app.register(fastifyStatic, { root, cacheControl: false, setHeaders: setCacheHeaders });

  // Client-side routes like /inbox have no file on disk, so they get the SPA entry point.
  app.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
    if (request.method !== "GET" || isApiRequest(request.url)) {
      return reply.code(404).send({ error: "Not Found" });
    }
    return reply.sendFile("index.html");
  });
}
