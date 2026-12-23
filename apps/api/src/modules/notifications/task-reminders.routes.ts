import { remindersSchema, type TaskReminders } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { idsAreValid } from "../tasks/task-extras.routes.js";
import type { TaskRemindersService } from "./task-reminders.service.js";

const body = z.object({ moments: remindersSchema });

interface OnTask {
  Params: { taskId: string };
}

function send(reply: FastifyReply, found: TaskReminders | undefined) {
  if (!found) {
    return reply.code(404).send({ message: "Task not found" });
  }
  return reply.send(found);
}

export function registerTaskRemindersRoutes(
  app: FastifyInstance,
  reminders: TaskRemindersService,
  auth: Auth,
) {
  const url = "/api/tasks/:taskId/reminders";
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  app.get<OnTask>(url, options, async (request, reply) =>
    send(reply, await reminders.get(signedInUser(request), request.params.taskId)),
  );
  app.put<OnTask>(url, options, async (request, reply) => {
    const parsed = body.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ message: z.prettifyError(parsed.error) });
    }
    const { taskId } = request.params;
    return send(reply, await reminders.set(signedInUser(request), taskId, parsed.data.moments));
  });
  app.delete<OnTask>(url, options, async (request, reply) =>
    send(reply, await reminders.reset(signedInUser(request), request.params.taskId)),
  );
}
