import { addSharesSchema, changeShareSchema, shareTargetSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { SharingService } from "./sharing.service.js";
import {
  idIsValid,
  parsed,
  send,
  sendDone,
  type ItemParams,
  type scopeReader,
  type VaultParams,
} from "./vault-requests.js";

function missingUnless(done: boolean) {
  if (done) {
    return undefined;
  }
  return "not-found";
}

export function registerSharing(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { sharing, auth }: { sharing: SharingService; auth: Auth },
) {
  const signedIn = requireRole(auth, ["owner", "admin", "member"]);
  const options = { preHandler: signedIn };
  const onShare = { preHandler: [signedIn, idIsValid] };

  app.get<VaultParams>(`${base}/shares`, options, async (request, reply) => {
    const target = parsed(shareTargetSchema, request.query, reply);
    if (!target) {
      return reply;
    }
    return send(reply, (await sharing.list(scopeOf(request), target)) ?? "not-found");
  });

  app.post<VaultParams>(`${base}/shares`, options, async (request, reply) => {
    const body = parsed(addSharesSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return sendDone(reply, missingUnless(await sharing.add(scopeOf(request), body)));
  });

  app.patch<ItemParams>(`${base}/shares/:id`, onShare, async (request, reply) => {
    const body = parsed(changeShareSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    const { id } = request.params;
    return sendDone(reply, missingUnless(await sharing.setLevel(scopeOf(request), id, body.level)));
  });

  app.delete<ItemParams>(`${base}/shares/:id`, onShare, async (request, reply) =>
    sendDone(reply, missingUnless(await sharing.remove(scopeOf(request), request.params.id))),
  );
}
