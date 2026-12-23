import type { FastifyReply } from "fastify";
import { mimeTypeFor } from "./image-type.js";
import type { ImageStorage } from "./image-storage.js";

// SVGs can contain scripts; this stops them running if someone opens the file directly.
export const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'";

export async function sendImage(reply: FastifyReply, storage: ImageStorage, fileName: string) {
  const file = await storage.read(fileName);
  const mimeType = mimeTypeFor(fileName);
  if (!file || !mimeType) {
    return reply.code(404).send({ message: "Image not found" });
  }
  return reply
    .header("content-type", mimeType)
    .header("cache-control", "public, max-age=31536000, immutable")
    .header("x-content-type-options", "nosniff")
    .header("content-security-policy", SVG_CSP)
    .send(file);
}
