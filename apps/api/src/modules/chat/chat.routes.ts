import {
  changeSeatSchema,
  chatPageQuerySchema,
  chatSearchSchema,
  editMessageSchema,
  emojiSchema,
  messageTaskSchema,
  readChatSchema,
  sendMessageSchema,
  startChatSchema,
  uploadNameSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { registerUpload } from "../../uploads/receive-file.js";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ChatFilesService } from "./chat-files.service.js";
import type { ChatService } from "./chat.service.js";

interface ChatRoutesParts {
  chat: ChatService;
  chatFiles: ChatFilesService;
  files: StoredFiles;
  auth: Auth;
}

const reactionBody = z.object({ emoji: emojiSchema, on: z.boolean() });
const uuid = z.uuid();
const GONE = "This isn't in your chats";

function parsed<Schema extends z.ZodType>(schema: Schema, value: unknown, reply: FastifyReply) {
  const result = schema.safeParse(value);
  if (!result.success) {
    void reply.code(400).send({ message: z.prettifyError(result.error) });
    return undefined;
  }
  return result.data;
}

function send(reply: FastifyReply, found: unknown, code = 200) {
  if (found === undefined) {
    return reply.code(404).send({ message: GONE });
  }
  return reply.code(code).send(found);
}

function sendDone(reply: FastifyReply, done: boolean) {
  if (!done) {
    return reply.code(404).send({ message: GONE });
  }
  return reply.code(204).send();
}

async function idsAreValid(request: FastifyRequest, reply: FastifyReply) {
  const ids = Object.values(request.params as Record<string, string>);
  if (!ids.every((id) => uuid.safeParse(id).success)) {
    await reply.code(404).send({ message: GONE });
  }
}

// Guests have no chats, as they have no projects or teams.
export function registerChatRoutes(
  app: FastifyInstance,
  { chat, chatFiles, files, auth }: ChatRoutesParts,
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  interface OnRoom {
    Params: { roomId: string };
  }
  interface OnThread {
    Params: { roomId: string; messageId: string };
  }
  interface OnMessage {
    Params: { messageId: string };
  }
  interface OnFile {
    Params: { fileId: string };
  }

  app.get("/api/chat/rooms", options, (request) => chat.rooms(signedInUser(request)));

  app.post("/api/chat/rooms", options, async (request, reply) => {
    const body = parsed(startChatSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const id = await chat.start(signedInUser(request), body.userIds);
    if (!id) {
      return reply.code(400).send({ message: "Choose people who can chat" });
    }
    return reply.code(201).send({ id });
  });

  app.get("/api/chat/search", options, async (request, reply) => {
    const query = parsed(chatSearchSchema, request.query, reply);
    if (!query) {
      return reply;
    }
    return chat.search(signedInUser(request), query.q);
  });

  app.patch<OnRoom>("/api/chat/rooms/:roomId", options, async (request, reply) => {
    const body = parsed(changeSeatSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { roomId } = request.params;
    return sendDone(reply, await chat.mute(signedInUser(request), roomId, body.muted));
  });

  app.put<OnRoom>("/api/chat/rooms/:roomId/read", options, async (request, reply) => {
    const body = parsed(readChatSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return sendDone(reply, await chat.read(signedInUser(request), request.params.roomId, body));
  });

  app.get<OnRoom>("/api/chat/rooms/:roomId/messages", options, async (request, reply) => {
    const query = parsed(chatPageQuerySchema, request.query, reply);
    if (!query) {
      return reply;
    }
    return send(reply, await chat.page(signedInUser(request), request.params.roomId, query));
  });

  app.post<OnRoom>("/api/chat/rooms/:roomId/messages", options, async (request, reply) => {
    const body = parsed(sendMessageSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const id = await chat.send(signedInUser(request), request.params.roomId, body);
    return send(reply, id && { id }, 201);
  });

  app.get<OnThread>(
    "/api/chat/rooms/:roomId/threads/:messageId",
    options,
    async (request, reply) => {
      const { roomId, messageId } = request.params;
      return send(reply, await chat.thread(signedInUser(request), roomId, messageId));
    },
  );

  app.patch<OnMessage>("/api/chat/messages/:messageId", options, async (request, reply) => {
    const body = parsed(editMessageSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return sendDone(reply, await chat.edit(signedInUser(request), request.params.messageId, body));
  });

  app.delete<OnMessage>("/api/chat/messages/:messageId", options, async (request, reply) =>
    sendDone(reply, await chat.remove(signedInUser(request), request.params.messageId)),
  );

  app.put<OnMessage>("/api/chat/messages/:messageId/reactions", options, async (request, reply) => {
    const body = parsed(reactionBody, request.body, reply);
    if (!body) {
      return reply;
    }
    const { messageId } = request.params;
    const actor = signedInUser(request);
    return sendDone(reply, await chat.react(actor, messageId, body.emoji, body.on));
  });

  app.post<OnMessage>("/api/chat/messages/:messageId/task", options, async (request, reply) => {
    const body = parsed(messageTaskSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { messageId } = request.params;
    return send(reply, await chat.makeTask(signedInUser(request), messageId, body), 201);
  });

  registerUpload(app, {
    ...options,
    url: "/api/chat/rooms/:roomId/files",
    maxBytes: files.maxBytes,
    query: uploadNameSchema,
    notFound: GONE,
    receive: (request, { name }, content) => {
      const { roomId } = request.params as OnRoom["Params"];
      return chatFiles.upload(signedInUser(request), roomId, name, content);
    },
  });

  app.delete<OnFile>("/api/chat/files/:fileId", options, async (request, reply) =>
    sendDone(reply, await chatFiles.remove(signedInUser(request), request.params.fileId)),
  );
}
