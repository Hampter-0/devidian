import {
  dependencySchema,
  duplicateTaskSchema,
  mergeTaskSchema,
  placeTaskSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { TaskProjectResult, TaskProjectsService } from "./task-projects.service.js";
import type { TaskSocialService } from "./task-social.service.js";
import type { TasksService } from "./tasks.service.js";

export interface TaskExtrasServices {
  tasks: TasksService;
  taskProjects: TaskProjectsService;
  social: TaskSocialService;
}

const uuid = z.uuid();
const searchQuery = z.object({
  q: z.string().trim().max(200).default(""),
  except: z.uuid().optional(),
});
const projectPlace = placeTaskSchema.partial();

const PROJECT_ERRORS: Record<Exclude<TaskProjectResult, "ok">, [number, string]> = {
  "not-found": [404, "Task or project not found"],
  subtask: [400, "A subtask is in the projects of its task"],
  "invalid-section": [400, "That section isn't in this project"],
};

function sendProject(reply: FastifyReply, result: TaskProjectResult) {
  if (result === "ok") {
    return reply.code(204).send();
  }
  const [code, message] = PROJECT_ERRORS[result];
  return reply.code(code).send({ message });
}

export function sendDone(reply: FastifyReply, done: boolean) {
  if (!done) {
    return reply.code(404).send({ message: "Task not found" });
  }
  return reply.code(204).send();
}

// Ids that aren't ids can't match anything, so they never reach the database.
export async function idsAreValid(request: FastifyRequest, reply: FastifyReply) {
  const { key: _key, ...ids } = request.params as Record<string, string>;
  if (!Object.values(ids).every((id) => uuid.safeParse(id).success)) {
    await reply.code(404).send({ message: "Task not found" });
  }
}

// What happens to a task besides its own fields, by its id: projects, people and links.
export function registerTaskExtrasRoutes(
  app: FastifyInstance,
  { tasks, taskProjects, social }: TaskExtrasServices,
  auth: Auth,
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  interface OnTask {
    Params: { taskId: string };
  }
  interface InProject {
    Params: { taskId: string; key: string };
  }
  interface ByPerson {
    Params: { taskId: string; userId: string };
  }

  app.get("/api/tasks/search", options, async (request, reply) => {
    const query = searchQuery.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ message: z.prettifyError(query.error) });
    }
    return social.search(signedInUser(request), query.data.q, query.data.except);
  });

  app.put<InProject>("/api/tasks/:taskId/projects/:key", options, async (request, reply) => {
    const body = projectPlace.safeParse(request.body ?? {});
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { taskId, key } = request.params;
    return sendProject(
      reply,
      await taskProjects.put(signedInUser(request), taskId, key, body.data),
    );
  });

  app.delete<InProject>("/api/tasks/:taskId/projects/:key", options, async (request, reply) => {
    const { taskId, key } = request.params;
    return sendProject(reply, await taskProjects.remove(signedInUser(request), taskId, key));
  });

  app.put<OnTask>("/api/tasks/:taskId/like", options, async (request, reply) =>
    sendDone(reply, await social.setLike(signedInUser(request), request.params.taskId, true)),
  );
  app.delete<OnTask>("/api/tasks/:taskId/like", options, async (request, reply) =>
    sendDone(reply, await social.setLike(signedInUser(request), request.params.taskId, false)),
  );

  for (const [method, on] of [
    ["PUT", true],
    ["DELETE", false],
  ] as const) {
    app.route<ByPerson>({
      method,
      url: "/api/tasks/:taskId/collaborators/:userId",
      ...options,
      handler: async (request, reply) => {
        const { taskId, userId } = request.params;
        const actor = signedInUser(request);
        return sendDone(reply, await social.setCollaborator(actor, taskId, userId, on));
      },
    });
  }

  for (const [url, on] of [
    ["/api/tasks/:taskId/dependencies", true],
    ["/api/tasks/:taskId/dependencies/remove", false],
  ] as const) {
    app.post<OnTask>(url, options, async (request, reply) => {
      const body = dependencySchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ message: "Give a task and which one waits" });
      }
      const actor = signedInUser(request);
      const { taskId } = request.params;
      return sendDone(reply, await social.setDependency(actor, taskId, body.data, on));
    });
  }

  app.post<OnTask>("/api/tasks/:taskId/duplicate", options, async (request, reply) => {
    const body = duplicateTaskSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const made = await tasks.duplicate(signedInUser(request), request.params.taskId, body.data);
    if (!made) {
      return reply.code(404).send({ message: "Task not found" });
    }
    return reply.code(201).send(made);
  });

  app.post<OnTask>("/api/tasks/:taskId/merge", options, async (request, reply) => {
    const body = mergeTaskSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: "Give the task to keep" });
    }
    const { taskId } = request.params;
    return sendDone(reply, await social.merge(signedInUser(request), taskId, body.data.intoId));
  });
}
