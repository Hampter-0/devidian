import { transferSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { TransfersService } from "./transfers.service.js";
import { idIsValid, parsed, send, type ItemParams, type scopeReader } from "./vault-requests.js";

export function registerTransfers(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { transfers, auth }: { transfers: TransfersService; auth: Auth },
) {
  const options = { preHandler: [requireRole(auth, ["owner", "admin", "member"]), idIsValid] };
  const kinds = { notes: transfers.note, folders: transfers.folder };

  for (const [kind, transfer] of Object.entries(kinds)) {
    app.post<ItemParams>(`${base}/${kind}/:id/transfer`, options, async (request, reply) => {
      const body = parsed(transferSchema, request.body, reply);
      if (!body) {
        return reply;
      }
      return send(reply, await transfer(scopeOf(request), request.params.id, body));
    });
  }
}
