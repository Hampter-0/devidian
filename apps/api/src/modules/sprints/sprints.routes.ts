import {
  completeSprintSchema,
  createSprintSchema,
  startSprintSchema,
  updateSprintSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { SprintResult, SprintsService } from "./sprints.service.js";

interface ProjectParams {
  Params: { key: string };
}

interface SprintParams {
  Params: { key: string; id: string };
}

const sprintId = z.uuid();
const NOT_FOUND = { message: "Sprint not found" };

const PROBLEMS: Record<Extract<SprintResult, string>, { code: number; message: string }> = {
  "not-found": { code: 404, message: NOT_FOUND.message },
  "wrong-days": { code: 400, message: "Give the sprint a start and an end after it" },
  "not-planned": { code: 409, message: "This sprint has already started" },
  "not-active": { code: 409, message: "This sprint isn't running" },
  "other-active": { code: 409, message: "Complete the current sprint first" },
  "wrong-target": { code: 400, message: "Move the open tasks to a planned sprint" },
};

function sendResult(reply: FastifyReply, result: SprintResult, successCode = 200) {
  if (typeof result !== "string") {
    return reply.code(successCode).send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

export function registerSprintsRoutes(app: FastifyInstance, sprints: SprintsService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/sprints";

  app.get<ProjectParams>(path, membersOnly, async (request, reply) => {
    const list = await sprints.list(signedInUser(request), request.params.key);
    if (!list) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return list;
  });

  app.post<ProjectParams>(path, membersOnly, async (request, reply) => {
    const body = createSprintSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { key } = request.params;
    return sendResult(reply, await sprints.create(signedInUser(request), key, body.data), 201);
  });

  app.patch<SprintParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const body = updateSprintSchema.safeParse(request.body);
    if (!sprintId.safeParse(id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendResult(reply, await sprints.update(signedInUser(request), key, id, body.data));
  });

  app.post<SprintParams>(`${path}/:id/start`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const body = startSprintSchema.safeParse(request.body);
    if (!sprintId.safeParse(id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendResult(reply, await sprints.start(signedInUser(request), key, id, body.data));
  });

  app.post<SprintParams>(`${path}/:id/complete`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const body = completeSprintSchema.safeParse(request.body);
    if (!sprintId.safeParse(id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendResult(reply, await sprints.complete(signedInUser(request), key, id, body.data));
  });

  app.delete<SprintParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const valid = sprintId.safeParse(id).success;
    if (!valid || !(await sprints.remove(signedInUser(request), key, id))) {
      return reply.code(404).send(NOT_FOUND);
    }
    return reply.code(204).send();
  });
}
