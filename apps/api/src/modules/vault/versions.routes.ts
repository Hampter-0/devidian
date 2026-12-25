import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import { idIsValid, send, type ItemParams, type scopeReader } from "./vault-requests.js";
import type { VersionsService } from "./versions.service.js";

interface VersionParams {
  Params: ItemParams["Params"] & { versionId: string };
}

const uuid = z.uuid();

export function registerVersions(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { versions, auth }: { versions: VersionsService; auth: Auth },
) {
  const signedIn = requireRole(auth, ["owner", "admin", "member"]);
  const options = { preHandler: [signedIn, idIsValid] };
  const versionOf = ({ params }: FastifyRequest<VersionParams>) =>
    uuid.safeParse(params.versionId).data;
  const url = `${base}/notes/:id/versions`;

  app.get<ItemParams>(url, options, async (request, reply) =>
    send(reply, await versions.list(scopeOf(request), request.params.id)),
  );

  app.get<VersionParams>(`${url}/:versionId`, options, async (request, reply) => {
    const id = versionOf(request);
    if (!id) {
      return send(reply, "not-found");
    }
    return send(reply, await versions.open(scopeOf(request), request.params.id, id));
  });

  app.post<VersionParams>(`${url}/:versionId/restore`, options, async (request, reply) => {
    const id = versionOf(request);
    if (!id) {
      return send(reply, "not-found");
    }
    return send(reply, await versions.restore(scopeOf(request), request.params.id, id));
  });
}
