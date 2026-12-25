import { createViewSchema, taskFilterSchema, updateViewSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ViewResult, ViewsService } from "./views.service.js";

interface IdParams {
  Params: { id: string };
}

const PROBLEMS = {
  "not-found": { code: 404, message: "View not found" },
  forbidden: { code: 403, message: "Only its maker or an admin can change this view" },
};
const listQuery = z.object({ filter: taskFilterSchema.default("all") });

function send(reply: FastifyReply, result: ViewResult, successCode = 200) {
  if (typeof result !== "string") {
    return reply.code(successCode).send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

function invalid(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerViewsRoutes(app: FastifyInstance, views: ViewsService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const known = (id: string) => z.uuid().safeParse(id).success;

  app.get("/api/views", membersOnly, (request) => views.list(signedInUser(request)));

  app.get("/api/views/tasks", membersOnly, async (request, reply) => {
    const query = listQuery.safeParse(request.query);
    if (!query.success) {
      return invalid(reply, query.error);
    }
    return views.tasks(signedInUser(request), query.data.filter);
  });

  app.post("/api/views", membersOnly, async (request, reply) => {
    const body = createViewSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    return send(reply, await views.create(signedInUser(request), body.data), 201);
  });

  app.patch<IdParams>("/api/views/:id", membersOnly, async (request, reply) => {
    const body = updateViewSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    if (!known(request.params.id)) {
      return send(reply, "not-found");
    }
    return send(reply, await views.update(signedInUser(request), request.params.id, body.data));
  });

  app.delete<IdParams>("/api/views/:id", membersOnly, async (request, reply) => {
    if (!known(request.params.id)) {
      return send(reply, "not-found");
    }
    const result = await views.remove(signedInUser(request), request.params.id);
    if (result !== "ok") {
      return send(reply, result);
    }
    return reply.code(204).send();
  });
}
