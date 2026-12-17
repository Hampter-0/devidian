import { moveTaskSchema, placeTaskSchema, taskFilterSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { MyTasksService } from "./my-tasks.service.js";

const listQuery = z.object({ filter: taskFilterSchema.default("all") });

export function registerMyTasksRoutes(app: FastifyInstance, myTasks: MyTasksService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get("/api/my-tasks", membersOnly, async (request, reply) => {
    const query = listQuery.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ message: z.prettifyError(query.error) });
    }
    return myTasks.list(signedInUser(request), query.data.filter);
  });

  app.put<{ Params: { taskId: string } }>(
    "/api/my-tasks/places/:taskId",
    membersOnly,
    async (request, reply) => {
      const id = z.uuid().safeParse(request.params.taskId);
      const body = placeTaskSchema.safeParse(request.body);
      if (!id.success || !body.success) {
        return reply.code(400).send({ message: "Give a section and a position" });
      }
      const result = await myTasks.place(signedInUser(request), id.data, body.data);
      if (result === "not-found") {
        return reply.code(404).send({ message: "Task not found" });
      }
      if (result === "invalid-section") {
        return reply.code(400).send({ message: "That section isn't in your tasks" });
      }
      return reply.code(204).send();
    },
  );

  app.put<{ Params: { taskId: string } }>(
    "/api/my-tasks/projects/:taskId",
    membersOnly,
    async (request, reply) => {
      const id = z.uuid().safeParse(request.params.taskId);
      const body = moveTaskSchema.safeParse(request.body);
      if (!id.success || !body.success) {
        return reply.code(400).send({ message: "Give a project" });
      }
      const result = await myTasks.move(signedInUser(request), id.data, body.data);
      if (result === "not-found") {
        return reply.code(404).send({ message: "Task or project not found" });
      }
      if (result === "subtask") {
        return reply.code(400).send({ message: "A subtask moves with its task" });
      }
      return reply.code(204).send();
    },
  );
}
