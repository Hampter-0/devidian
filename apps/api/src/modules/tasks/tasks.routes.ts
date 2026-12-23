import { createTaskSchema, taskFilterSchema, updateTaskSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { TasksService, UpdateTaskResult } from "./tasks.service.js";

interface ProjectParams {
  Params: { key: string };
}

interface TaskParams {
  Params: { key: string; number: string };
}

const listQuery = z.object({ filter: taskFilterSchema.default("all") });
const taskNumber = z.coerce.number().int().positive();

const NOT_FOUND = { message: "Task not found" };

function sendUpdated(reply: FastifyReply, result: UpdateTaskResult, successCode = 200) {
  if (result === "not-found") {
    return reply.code(404).send(NOT_FOUND);
  }
  if (result === "invalid-section") {
    return reply.code(400).send({ message: "That section isn't in this project" });
  }
  if (result === "invalid-sprint") {
    return reply.code(400).send({ message: "That sprint isn't open in this project" });
  }
  if (result === "invalid-parent") {
    return reply.code(400).send({ message: "That task can't have subtasks" });
  }
  if (result === "invalid-label") {
    return reply.code(400).send({ message: "That label isn't in this project" });
  }
  if (result === "invalid-assignee") {
    return reply.code(400).send({ message: "That person can't see this project" });
  }
  return reply.code(successCode).send(result);
}

export function registerTasksRoutes(app: FastifyInstance, tasks: TasksService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get<ProjectParams>("/api/projects/:key/assignees", membersOnly, async (request, reply) => {
    const people = await tasks.assignees(signedInUser(request), request.params.key);
    if (!people) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return people;
  });

  app.get<ProjectParams>("/api/projects/:key/tasks", membersOnly, async (request, reply) => {
    const query = listQuery.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ message: z.prettifyError(query.error) });
    }
    const list = await tasks.list(signedInUser(request), request.params.key, query.data.filter);
    if (!list) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return list;
  });

  app.post<ProjectParams>("/api/projects/:key/tasks", membersOnly, async (request, reply) => {
    const body = createTaskSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const created = await tasks.create(signedInUser(request), request.params.key, body.data);
    if (created === "not-found") {
      return reply.code(404).send({ message: "Project not found" });
    }
    return sendUpdated(reply, created, 201);
  });

  app.get<TaskParams>("/api/projects/:key/tasks/:number", membersOnly, async (request, reply) => {
    const number = taskNumber.safeParse(request.params.number);
    const { key } = request.params;
    const found = number.success && (await tasks.get(signedInUser(request), key, number.data));
    if (!found) {
      return reply.code(404).send(NOT_FOUND);
    }
    return found;
  });

  app.patch<TaskParams>("/api/projects/:key/tasks/:number", membersOnly, async (request, reply) => {
    const number = taskNumber.safeParse(request.params.number);
    const body = updateTaskSchema.safeParse(request.body);
    if (!number.success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { key } = request.params;
    return sendUpdated(
      reply,
      await tasks.update(signedInUser(request), key, number.data, body.data),
    );
  });

  app.delete<TaskParams>(
    "/api/projects/:key/tasks/:number",
    membersOnly,
    async (request, reply) => {
      const number = taskNumber.safeParse(request.params.number);
      if (!number.success) {
        return reply.code(404).send(NOT_FOUND);
      }
      if (!(await tasks.remove(signedInUser(request), request.params.key, number.data))) {
        return reply.code(404).send(NOT_FOUND);
      }
      return reply.code(204).send();
    },
  );
}
