import { uploadQuerySchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import type { Readable } from "node:stream";
import { z } from "zod";
import { FileTooLargeError, type FileStorage } from "../../uploads/file-storage.js";
import { sendFile } from "../../uploads/send-file.js";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { idsAreValid } from "../tasks/task-extras.routes.js";
import type { AttachmentsService } from "./attachments.service.js";

const fileQuery = z.object({ download: z.stringbool().default(false) });
const FILE = "application/octet-stream";

export function registerAttachmentsRoutes(
  app: FastifyInstance,
  attachments: AttachmentsService,
  storage: FileStorage,
  auth: Auth,
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  interface OnTask {
    Params: { taskId: string };
  }
  interface OnFile {
    Params: { attachmentId: string };
  }

  function sendTooLarge(reply: FastifyReply) {
    const limit = String(Math.floor(attachments.maxBytes / 1024 / 1024));
    return reply.code(413).send({ message: `Files can be up to ${limit} MB` });
  }

  app.get<OnTask>("/api/tasks/:taskId/attachments", options, async (request, reply) => {
    const list = await attachments.list(signedInUser(request), request.params.taskId);
    if (!list) {
      return reply.code(404).send({ message: "Task not found" });
    }
    return list;
  });

  // A scope of its own, as only an upload takes a body it reads itself.
  app.register((uploads, _options, done) => {
    uploads.addContentTypeParser(FILE, (_request, payload, parsed) => {
      parsed(null, payload);
    });
    uploads.post<OnTask>("/api/tasks/:taskId/attachments", options, async (request, reply) => {
      const query = uploadQuerySchema.safeParse(request.query);
      if (!query.success || request.headers["content-type"] !== FILE) {
        return reply.code(400).send({ message: "Send a file and its name" });
      }
      if (Number(request.headers["content-length"] ?? 0) > attachments.maxBytes) {
        return sendTooLarge(reply);
      }
      const { taskId } = request.params;
      const content = request.body as Readable;
      try {
        const id = await attachments.upload(signedInUser(request), taskId, query.data, content);
        if (!id) {
          return await reply.code(404).send({ message: "Task not found" });
        }
        return await reply.code(201).send({ id });
      } catch (error) {
        if (error instanceof FileTooLargeError) {
          return sendTooLarge(reply);
        }
        if (request.raw.destroyed && !request.raw.complete) {
          return reply.code(400).send({ message: "The upload was stopped" });
        }
        throw error;
      }
    });
    done();
  });

  app.get<OnFile>("/api/attachments/:attachmentId/file", options, async (request, reply) => {
    const found = await attachments.find(signedInUser(request), request.params.attachmentId);
    if (!found) {
      return reply.code(404).send({ message: "File not found" });
    }
    const query = fileQuery.safeParse(request.query);
    const download = query.data?.download ?? false;
    return sendFile(reply, storage, { ...found, download, range: request.headers.range });
  });

  app.delete<OnFile>("/api/attachments/:attachmentId", options, async (request, reply) => {
    if (!(await attachments.remove(signedInUser(request), request.params.attachmentId))) {
      return reply.code(404).send({ message: "File not found" });
    }
    return reply.code(204).send();
  });
}
