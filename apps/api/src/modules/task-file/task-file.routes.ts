import { importTasksSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { TaskFileService } from "./task-file.service.js";

interface KeyParams {
  Params: { key: string };
}

const MAX_BYTES = 20 * 1024 * 1024;

export function registerTaskFileRoutes(app: FastifyInstance, tasks: TaskFileService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get<KeyParams>("/api/projects/:key/task-file", membersOnly, async (request, reply) => {
    const made = await tasks.export(signedInUser(request), request.params.key);
    if (!made) {
      return reply.code(404).send({ message: "Project not found" });
    }
    const name = encodeURIComponent(made.name).replace(/['()*]/g, "_");
    return reply
      .header("content-type", "application/json; charset=utf-8")
      .header("content-disposition", `attachment; filename*=UTF-8''${name}`)
      .header("cache-control", "no-store")
      .send(JSON.stringify(made.file, null, 2));
  });

  app.post<KeyParams>(
    "/api/projects/:key/task-file",
    { ...membersOnly, bodyLimit: MAX_BYTES },
    async (request, reply) => {
      const body = importTasksSchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ message: z.prettifyError(body.error) });
      }
      const made = await tasks.import(signedInUser(request), request.params.key, body.data);
      if (!made) {
        return reply.code(404).send({ message: "Project not found" });
      }
      if (made.status === "invalid") {
        return reply.code(400).send({ message: made.message });
      }
      return made.result;
    },
  );
}
