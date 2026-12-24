import { renameTagSchema, savePropertiesSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { PropertiesService } from "./properties.service.js";
import {
  idIsValid,
  parsed,
  send,
  sendDone,
  type ItemParams,
  type scopeReader,
  type VaultParams,
} from "./vault-requests.js";

export function registerProperties(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { properties, auth }: { properties: PropertiesService; auth: Auth },
) {
  const signedIn = requireRole(auth, ["owner", "admin", "member"]);
  const onNote = { preHandler: [signedIn, idIsValid] };

  app.put<ItemParams>(`${base}/notes/:id/properties`, onNote, async (request, reply) => {
    const body = parsed(savePropertiesSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await properties.save(scopeOf(request), request.params.id, body));
  });

  app.patch<VaultParams>(`${base}/tags`, { preHandler: signedIn }, async (request, reply) => {
    const body = parsed(renameTagSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return sendDone(reply, await properties.renameTag(scopeOf(request), body));
  });
}
