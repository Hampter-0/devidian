import {
  createTemplateSchema,
  refreshTemplateSchema,
  updateTemplateSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ProjectTemplatesService, TemplateResult } from "./project-templates.service.js";

interface IdParams {
  Params: { id: string };
}

const PROBLEMS = {
  "not-found": { code: 404, message: "Template not found" },
  "no-project": { code: 404, message: "Project not found" },
  forbidden: { code: 403, message: "Only its maker or an admin can change this template" },
};

function send(reply: FastifyReply, result: TemplateResult, successCode = 200) {
  if (typeof result !== "string") {
    return reply.code(successCode).send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

function invalid(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerProjectTemplatesRoutes(
  app: FastifyInstance,
  templates: ProjectTemplatesService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const known = (id: string) => z.uuid().safeParse(id).success;

  app.get("/api/project-templates", membersOnly, (request) =>
    templates.list(signedInUser(request)),
  );

  app.post("/api/project-templates", membersOnly, async (request, reply) => {
    const body = createTemplateSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    return send(reply, await templates.create(signedInUser(request), body.data), 201);
  });

  app.patch<IdParams>("/api/project-templates/:id", membersOnly, async (request, reply) => {
    const body = updateTemplateSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    if (!known(request.params.id)) {
      return send(reply, "not-found");
    }
    return send(reply, await templates.update(signedInUser(request), request.params.id, body.data));
  });

  app.put<IdParams>("/api/project-templates/:id/content", membersOnly, async (request, reply) => {
    const body = refreshTemplateSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    if (!known(request.params.id)) {
      return send(reply, "not-found");
    }
    return send(
      reply,
      await templates.refresh(signedInUser(request), request.params.id, body.data),
    );
  });

  app.delete<IdParams>("/api/project-templates/:id", membersOnly, async (request, reply) => {
    if (!known(request.params.id)) {
      return send(reply, "not-found");
    }
    const result = await templates.remove(signedInUser(request), request.params.id);
    if (result !== "ok") {
      return send(reply, result);
    }
    return reply.code(204).send();
  });
}
