import { localMomentSchema, vaultSettingsSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { DailyService } from "./daily.service.js";
import { parsed, send, sendDone, type scopeReader, type VaultParams } from "./vault-requests.js";

export function registerDaily(
  app: FastifyInstance,
  base: string,
  scopeOf: ReturnType<typeof scopeReader>,
  { daily, auth }: { daily: DailyService; auth: Auth },
) {
  const options = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.post<VaultParams>(`${base}/daily`, options, async (request, reply) => {
    const body = parsed(localMomentSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return send(reply, await daily.open(scopeOf(request), body));
  });

  app.put<VaultParams>(`${base}/settings`, options, async (request, reply) => {
    const body = parsed(vaultSettingsSchema, request.body, reply);
    if (!body) {
      return reply;
    }
    return sendDone(reply, await daily.configure(scopeOf(request), body));
  });
}
