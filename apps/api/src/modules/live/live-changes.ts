import { LIVE_HEADER } from "@devidian/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { LiveHub } from "./live-hub.js";
import { placesOf } from "./live-places.js";
import type { LiveRepository } from "./live.repository.js";

const id = z.uuid().optional().catch(undefined);

const paramsSchema = z.object({
  id,
  key: z.string().optional(),
  number: z.coerce.number().int().positive().max(2_147_483_647).optional().catch(undefined),
  taskId: id,
  storyId: id,
  attachmentId: id,
});

// The other task a merge or a dependency is about.
const bodySchema = z.object({ intoId: id, otherId: id }).catch({});

const READS = new Set(["GET", "HEAD", "OPTIONS"]);

interface Touched {
  taskIds: string[];
  keys: string[];
}

// Tells the open pages about every change that was saved, whichever route it came through.
export function announceChanges(
  app: FastifyInstance,
  hub: LiveHub,
  live: LiveRepository,
  access: Pick<TaskAccessRepository, "byRef">,
) {
  const before = new WeakMap<FastifyRequest, Touched>();

  async function tasksOf(request: FastifyRequest) {
    const { key, number, taskId, storyId, attachmentId } = paramsSchema.parse(request.params ?? {});
    const { intoId, otherId } = bodySchema.parse(request.body);
    const found = [taskId, intoId, otherId];
    if (key && number) {
      found.push((await access.byRef(key, number))?.id);
    }
    if (storyId) {
      found.push(await live.taskOfStory(storyId));
    }
    if (attachmentId) {
      found.push(await live.taskOfAttachment(attachmentId));
    }
    return found.filter((one) => one !== undefined);
  }

  app.addHook("preHandler", async (request) => {
    if (READS.has(request.method)) {
      return;
    }
    // A task can leave a project, or be gone altogether, once this is saved.
    const taskIds = await tasksOf(request);
    before.set(request, { taskIds, keys: await live.keysOf(taskIds) });
  });

  app.addHook("onResponse", async (request, reply) => {
    const touched = before.get(request);
    if (!touched || reply.statusCode >= 300) {
      return;
    }
    const { taskIds } = touched;
    const params = paramsSchema.parse(request.params ?? {});
    const places = placesOf({ route: request.routeOptions.url ?? "", params });
    if (places.length === 0 && taskIds.length === 0) {
      return;
    }
    const keys = [...touched.keys, ...(await live.keysOf(taskIds))];
    const from = request.headers[LIVE_HEADER];
    hub.changed([...places, ...keys.map((key) => `project:${key}`)], {
      from: [from].flat()[0],
      taskIds,
    });
  });
}
