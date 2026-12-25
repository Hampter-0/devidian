import { addNoteCommentSchema, changeNoteCommentSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { NoteCommentsService } from "./note-comments.service.js";
import {
  idIsValid,
  parsed,
  send,
  sendDone,
  type ItemParams,
  type scopeReader,
} from "./vault-requests.js";

interface CommentParams {
  Params: ItemParams["Params"] & { commentId: string };
}

export function registerNoteComments(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { noteComments, auth }: { noteComments: NoteCommentsService; auth: Auth },
) {
  const options = {
    preHandler: [requireRole(auth, ["owner", "admin", "member"]), idIsValid],
  };
  const url = `${base}/notes/:id/comments`;

  app.get<ItemParams>(url, options, async (request, reply) =>
    send(reply, await noteComments.list(scopeOf(request), request.params.id)),
  );

  app.post<ItemParams>(url, options, async (request, reply) => {
    const body = parsed(addNoteCommentSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { id } = request.params;
    return send(reply, await noteComments.add(scopeOf(request), id, body), 201);
  });

  app.patch<CommentParams>(`${url}/:commentId`, options, async (request, reply) => {
    const body = parsed(changeNoteCommentSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { id, commentId } = request.params;
    return send(reply, await noteComments.change(scopeOf(request), id, commentId, body));
  });

  app.delete<CommentParams>(`${url}/:commentId`, options, async (request, reply) => {
    const { id, commentId } = request.params;
    return sendDone(reply, await noteComments.remove(scopeOf(request), id, commentId));
  });
}
