import {
  changeStickyBoardSchema,
  createStickyBoardSchema,
  makeStickyTasksSchema,
  stickyColorsSchema,
  updateStickyBoardSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { StickiesService } from "./stickies.service.js";

interface KeyParams {
  Params: { key: string };
}

interface BoardParams {
  Params: { key: string; id: string };
}

const uuid = z.uuid();

function sendFound(reply: FastifyReply, found: object | undefined, code = 200) {
  if (!found) {
    return reply.code(404).send({ message: "Board not found" });
  }
  return reply.code(code).send(found);
}

function sendProblem(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerStickiesRoutes(
  app: FastifyInstance,
  stickies: StickiesService,
  auth: Auth,
) {
  const role = requireRole(auth, ["owner", "admin", "member"]);
  const membersOnly = { preHandler: role };
  const onBoard = {
    preHandler: [
      role,
      // An id that isn't one can't match anything, so it never reaches the database.
      async (request: { params: unknown }, reply: FastifyReply) => {
        if (!uuid.safeParse((request.params as { id: string }).id).success) {
          await sendFound(reply, undefined);
        }
      },
    ],
  };
  const path = "/api/projects/:key/stickies";
  const board = `${path}/boards/:id`;

  app.get<KeyParams>(path, membersOnly, async (request, reply) =>
    sendFound(reply, await stickies.list(signedInUser(request), request.params.key)),
  );

  app.put<KeyParams>(`${path}/colors`, membersOnly, async (request, reply) => {
    const body = stickyColorsSchema.safeParse(request.body);
    if (!body.success) {
      return sendProblem(reply, body.error);
    }
    const { key } = request.params;
    return sendFound(reply, await stickies.setColors(signedInUser(request), key, body.data));
  });

  app.post<KeyParams>(`${path}/boards`, membersOnly, async (request, reply) => {
    const body = createStickyBoardSchema.safeParse(request.body);
    if (!body.success) {
      return sendProblem(reply, body.error);
    }
    const { key } = request.params;
    return sendFound(reply, await stickies.create(signedInUser(request), key, body.data), 201);
  });

  app.get<BoardParams>(board, onBoard, async (request, reply) => {
    const { key, id } = request.params;
    return sendFound(reply, await stickies.get(signedInUser(request), key, id));
  });

  app.patch<BoardParams>(board, onBoard, async (request, reply) => {
    const { key, id } = request.params;
    const body = updateStickyBoardSchema.safeParse(request.body);
    if (!body.success) {
      return sendProblem(reply, body.error);
    }
    return sendFound(reply, await stickies.update(signedInUser(request), key, id, body.data));
  });

  app.delete<BoardParams>(board, onBoard, async (request, reply) => {
    const { key, id } = request.params;
    if (!(await stickies.remove(signedInUser(request), key, id))) {
      return sendFound(reply, undefined);
    }
    return reply.code(204).send();
  });

  app.post<BoardParams>(`${board}/changes`, onBoard, async (request, reply) => {
    const { key, id } = request.params;
    const body = changeStickyBoardSchema.safeParse(request.body);
    if (!body.success) {
      return sendProblem(reply, body.error);
    }
    return sendFound(reply, await stickies.change(signedInUser(request), key, id, body.data));
  });

  app.post<BoardParams>(`${board}/tasks`, onBoard, async (request, reply) => {
    const { key, id } = request.params;
    const body = makeStickyTasksSchema.safeParse(request.body);
    if (!body.success) {
      return sendProblem(reply, body.error);
    }
    const made = await stickies.makeTasks(signedInUser(request), key, id, body.data);
    if (made === "invalid-sprint") {
      return reply.code(400).send({ message: "This sprint isn't open anymore" });
    }
    return sendFound(reply, made);
  });

  app.get<BoardParams>("/api/tasks/:id/sticky", onBoard, async (request) => ({
    sticky: await stickies.ofTask(signedInUser(request), request.params.id),
  }));
}
