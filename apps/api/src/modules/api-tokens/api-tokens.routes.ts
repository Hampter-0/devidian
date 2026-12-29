import { createApiTokenSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ApiTokensService } from "./api-tokens.service.js";

export function registerApiTokensRoutes(
  app: FastifyInstance,
  tokens: ApiTokensService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get("/api/api-tokens", membersOnly, (request) => tokens.list(signedInUser(request)));

  app.post("/api/api-tokens", membersOnly, async (request, reply) => {
    const body = createApiTokenSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return reply.code(201).send(await tokens.create(signedInUser(request), body.data));
  });

  app.delete<{ Params: { id: string } }>(
    "/api/api-tokens/:id",
    membersOnly,
    async (request, reply) => {
      const id = z.uuid().safeParse(request.params.id);
      if (!id.success || !(await tokens.remove(signedInUser(request), id.data))) {
        return reply.code(404).send({ message: "Not found" });
      }
      return reply.code(204).send();
    },
  );
}
