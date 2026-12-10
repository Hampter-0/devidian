import { LOGO_MAX_BYTES, LOGO_TYPES, updateWorkspaceSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import { mimeTypeFor } from "./image-type.js";
import type { LogoStorage } from "./logo-storage.js";
import { LOGO_ROUTE, type WorkspaceService } from "./workspace.service.js";

// SVGs can contain scripts; this stops them running if someone opens the file directly.
const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'";

export function registerWorkspaceRoutes(
  app: FastifyInstance,
  workspace: WorkspaceService,
  storage: LogoStorage,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.addContentTypeParser(
    [...LOGO_TYPES],
    { parseAs: "buffer", bodyLimit: LOGO_MAX_BYTES },
    (_request, body, done) => {
      done(null, body);
    },
  );

  app.get("/api/workspace", () => workspace.get());

  app.patch("/api/workspace", adminsOnly, async (request, reply) => {
    const body = updateWorkspaceSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const updated = await workspace.rename(body.data.name);
    if (!updated) {
      return reply.code(404).send({ message: "Workspace not found" });
    }
    return updated;
  });

  app.put(LOGO_ROUTE, adminsOnly, async (request, reply) => {
    if (!Buffer.isBuffer(request.body)) {
      return reply.code(415).send({ message: "Upload a PNG, JPG, WebP or SVG image" });
    }
    const result = await workspace.setLogo(request.body);
    if (result === "unsupported-type") {
      return reply.code(415).send({ message: "Upload a PNG, JPG, WebP or SVG image" });
    }
    if (result === "no-workspace") {
      return reply.code(404).send({ message: "Workspace not found" });
    }
    return workspace.get();
  });

  app.delete(LOGO_ROUTE, adminsOnly, async () => {
    await workspace.removeLogo();
    return workspace.get();
  });

  app.get<{ Params: { file: string } }>(`${LOGO_ROUTE}/:file`, async (request, reply) => {
    const file = await storage.read(request.params.file);
    const mimeType = mimeTypeFor(request.params.file);
    if (!file || !mimeType) {
      return reply.code(404).send({ message: "Logo not found" });
    }
    return reply
      .header("content-type", mimeType)
      .header("cache-control", "public, max-age=31536000, immutable")
      .header("x-content-type-options", "nosniff")
      .header("content-security-policy", SVG_CSP)
      .send(file);
  });
}
