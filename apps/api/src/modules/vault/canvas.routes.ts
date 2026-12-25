import { saveCanvasSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { CanvasService } from "./canvas.service.js";
import { idIsValid, parsed, send, type ItemParams, type scopeReader } from "./vault-requests.js";

const MAX_BYTES = 5 * 1024 * 1024;

export function registerCanvas(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { canvas, auth }: { canvas: CanvasService; auth: Auth },
) {
  const options = {
    bodyLimit: MAX_BYTES,
    preHandler: [requireRole(auth, ["owner", "admin", "member"]), idIsValid],
  };

  app.put<ItemParams>(`${base}/notes/:id/canvas`, options, async (request, reply) => {
    const body = parsed(saveCanvasSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await canvas.save(scopeOf(request), request.params.id, body));
  });
}
