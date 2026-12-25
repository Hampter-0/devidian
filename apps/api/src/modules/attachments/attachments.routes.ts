import { uploadQuerySchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { FileStorage } from "../../uploads/file-storage.js";
import { registerUpload } from "../../uploads/receive-file.js";
import { sendFile } from "../../uploads/send-file.js";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { idsAreValid } from "../tasks/task-extras.routes.js";
import type { ChatFilesService } from "../chat/chat-files.service.js";
import type { VaultFilesService } from "../vault/vault-files.service.js";
import type { AttachmentsService } from "./attachments.service.js";

const fileQuery = z.object({ download: z.stringbool().default(false) });

interface AttachmentsRoutesParts {
  attachments: AttachmentsService;
  vaultFiles: VaultFilesService;
  chatFiles: ChatFilesService;
  files: StoredFiles;
  fileStorage: FileStorage;
  auth: Auth;
}

export function registerAttachmentsRoutes(
  app: FastifyInstance,
  { attachments, vaultFiles, chatFiles, files, fileStorage, auth }: AttachmentsRoutesParts,
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idsAreValid] };

  interface OnTask {
    Params: { taskId: string };
  }
  interface OnFile {
    Params: { attachmentId: string };
  }

  app.get<OnTask>("/api/tasks/:taskId/attachments", options, async (request, reply) => {
    const list = await attachments.list(signedInUser(request), request.params.taskId);
    if (!list) {
      return reply.code(404).send({ message: "Task not found" });
    }
    return list;
  });

  registerUpload(app, {
    ...options,
    url: "/api/tasks/:taskId/attachments",
    maxBytes: files.maxBytes,
    query: uploadQuerySchema,
    notFound: "Task not found",
    receive: (request, query, content) => {
      const { taskId } = request.params as OnTask["Params"];
      return attachments.upload(signedInUser(request), taskId, query, content);
    },
  });

  app.get<OnFile>("/api/attachments/:attachmentId/file", options, async (request, reply) => {
    const actor = signedInUser(request);
    const { attachmentId } = request.params;
    // Tasks, notes and chats show their files from the same address.
    const found =
      (await attachments.find(actor, attachmentId)) ??
      (await vaultFiles.find(actor, attachmentId)) ??
      (await chatFiles.find(actor, attachmentId));
    if (!found) {
      return reply.code(404).send({ message: "File not found" });
    }
    const query = fileQuery.safeParse(request.query);
    const download = query.data?.download ?? false;
    return sendFile(reply, fileStorage, { ...found, download, range: request.headers.range });
  });

  app.delete<OnFile>("/api/attachments/:attachmentId", options, async (request, reply) => {
    if (!(await attachments.remove(signedInUser(request), request.params.attachmentId))) {
      return reply.code(404).send({ message: "File not found" });
    }
    return reply.code(204).send();
  });
}
