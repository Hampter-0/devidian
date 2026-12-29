import { updateWorkspaceSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import { sendImage } from "../../uploads/send-image.js";
import { imageRoute, type BrandImage, type WorkspaceService } from "./workspace.service.js";

const WRONG_TYPE: Record<BrandImage, string> = {
  logo: "Upload a PNG, JPG, WebP or SVG image",
  icon: "Upload a PNG image of 512 by 512 pixels",
};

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
    const updated = await workspace.update(body.data);
    if (!updated) {
      return reply.code(404).send({ message: "Workspace not found" });
    }
    return updated;
  });

  for (const kind of ["logo", "icon"] as const) {
    const route = imageRoute(kind);

    app.put(route, adminsOnly, async (request, reply) => {
      if (!Buffer.isBuffer(request.body)) {
        return reply.code(415).send({ message: WRONG_TYPE[kind] });
      }
      const result = await workspace.setImage(kind, request.body);
      if (result === "unsupported-type") {
        return reply.code(415).send({ message: WRONG_TYPE[kind] });
      }
      if (result === "no-workspace") {
        return reply.code(404).send({ message: "Workspace not found" });
      }
      return workspace.get();
    });

    app.delete(route, adminsOnly, async () => {
      await workspace.removeImage(kind);
      return workspace.get();
    });

    app.get<{ Params: { file: string } }>(`${route}/:file`, (request, reply) =>
      sendImage(reply, storage, request.params.file),
    );
  }
}
