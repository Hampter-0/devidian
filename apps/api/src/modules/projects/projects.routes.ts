import {
  createProjectSchema,
  duplicateProjectSchema,
  projectAccessSchema,
  updateProjectSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ProjectResult, ProjectsService } from "./projects.service.js";

interface KeyParams {
  Params: { key: string };
}

const listQuery = z.object({ archived: z.enum(["true", "false"]).default("false") });

function sendProject(reply: FastifyReply, result: ProjectResult, successCode = 200) {
  if (result === "not-found") {
    return reply.code(404).send({ message: "Project not found" });
  }
  if (result === "no-template") {
    return reply.code(404).send({ message: "Template not found" });
  }
  if (result === "key-taken") {
    return reply.code(409).send({ message: "Another project already uses this key" });
  }
  if (result === "no-access-left") {
    return reply.code(400).send({ message: "Keep at least one person or team" });
  }
  if (result === "left") {
    return reply.code(204).send();
  }
  return reply.code(successCode).send(result);
}

function invalid(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerProjectsRoutes(
  app: FastifyInstance,
  projects: ProjectsService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get("/api/projects", membersOnly, (request) => {
    const query = listQuery.parse(request.query);
    return projects.list(signedInUser(request), query.archived === "true");
  });

  app.post("/api/projects", membersOnly, async (request, reply) => {
    const body = createProjectSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    return sendProject(reply, await projects.create(signedInUser(request), body.data), 201);
  });

  app.get<KeyParams>("/api/projects/:key", membersOnly, async (request, reply) => {
    const project = await projects.get(signedInUser(request), request.params.key);
    return sendProject(reply, project ?? "not-found");
  });

  app.post<KeyParams>("/api/projects/:key/duplicate", membersOnly, async (request, reply) => {
    const body = duplicateProjectSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    const result = await projects.duplicate(signedInUser(request), request.params.key, body.data);
    return sendProject(reply, result, 201);
  });

  app.patch<KeyParams>("/api/projects/:key", membersOnly, async (request, reply) => {
    const body = updateProjectSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    const result = await projects.update(signedInUser(request), request.params.key, body.data);
    return sendProject(reply, result);
  });

  app.put<KeyParams>("/api/projects/:key/access", membersOnly, async (request, reply) => {
    const body = projectAccessSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    const result = await projects.setAccess(signedInUser(request), request.params.key, body.data);
    return sendProject(reply, result);
  });

  app.put<KeyParams>("/api/projects/:key/pin", membersOnly, async (request, reply) => {
    return sendProject(
      reply,
      await projects.setPinned(signedInUser(request), request.params.key, true),
    );
  });

  app.delete<KeyParams>("/api/projects/:key/pin", membersOnly, async (request, reply) => {
    return sendProject(
      reply,
      await projects.setPinned(signedInUser(request), request.params.key, false),
    );
  });

  app.delete<KeyParams>("/api/projects/:key", membersOnly, async (request, reply) => {
    const result = await projects.remove(signedInUser(request), request.params.key);
    if (result === "not-found") {
      return reply.code(404).send({ message: "Project not found" });
    }
    if (result === "forbidden") {
      return reply
        .code(403)
        .send({ message: "Only the creator or an admin can delete this project" });
    }
    return reply.code(204).send();
  });
}
