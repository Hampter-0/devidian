import { updateWorkspaceSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import { sendImage } from "../../uploads/send-image.js";
import { LOGO_ROUTE, type WorkspaceService } from "./workspace.service.js";

export function registerWorkspaceRoutes(
  app: FastifyInstance,
  workspace: WorkspaceService,
  storage: ImageStorage,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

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

  app.get<{ Params: { file: string } }>(`${LOGO_ROUTE}/:file`, (request, reply) =>
    sendImage(reply, storage, request.params.file),
  );
}
