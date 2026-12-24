import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { LinksService } from "./links.service.js";
import { send, type scopeReader, type VaultParams } from "./vault-requests.js";

export function registerLinks(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { links, auth }: { links: LinksService; auth: Auth },
) {
  const options = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get<VaultParams>(`${base}/links`, options, async (request, reply) =>
    send(reply, await links.list(scopeOf(request))),
  );
}
