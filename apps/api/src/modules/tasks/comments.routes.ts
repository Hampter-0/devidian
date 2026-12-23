import { editCommentSchema, emojiSchema, newCommentSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { CommentsService } from "./comments.service.js";
import { idsAreValid, sendDone } from "./task-extras.routes.js";

const reactionBody = z.object({ emoji: emojiSchema, on: z.boolean() });
const pinBody = z.object({ pinned: z.boolean() });

// What people say about a task, and what happened to it.
export function registerCommentsRoutes(
  app: FastifyInstance,
  comments: CommentsService,
  auth: Auth,
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  interface OnTask {
    Params: { taskId: string };
  }
  interface OnComment {
    Params: { storyId: string };
  }

  app.get<OnTask>("/api/tasks/:taskId/stories", options, async (request, reply) => {
    const list = await comments.list(signedInUser(request), request.params.taskId);
    if (!list) {
      return reply.code(404).send({ message: "Task not found" });
    }
    return list;
  });

  app.post<OnTask>("/api/tasks/:taskId/comments", options, async (request, reply) => {
    const body = newCommentSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { taskId } = request.params;
    return sendDone(reply, await comments.add(signedInUser(request), taskId, body.data));
  });

  app.patch<OnComment>("/api/comments/:storyId", options, async (request, reply) => {
    const body = editCommentSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { storyId } = request.params;
    return sendDone(reply, await comments.edit(signedInUser(request), storyId, body.data));
  });

  app.delete<OnComment>("/api/comments/:storyId", options, async (request, reply) =>
    sendDone(reply, await comments.remove(signedInUser(request), request.params.storyId)),
  );

  app.put<OnComment>("/api/comments/:storyId/pin", options, async (request, reply) => {
    const body = pinBody.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: "Say whether to pin it" });
    }
    const { storyId } = request.params;
    return sendDone(reply, await comments.pin(signedInUser(request), storyId, body.data.pinned));
  });

  app.put<OnComment>("/api/comments/:storyId/reactions", options, async (request, reply) => {
    const body = reactionBody.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: "Pick an emoji" });
    }
    const { emoji, on } = body.data;
    const { storyId } = request.params;
    return sendDone(reply, await comments.react(signedInUser(request), storyId, emoji, on));
  });
}
