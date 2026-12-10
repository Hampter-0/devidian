import type { SessionUser } from "@devidian/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";
import { toFetchHeaders } from "./fetch-headers.js";

type Role = SessionUser["role"];

export function requireRole(auth: Auth, roles: readonly Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await auth.api.getSession({ headers: toFetchHeaders(request.headers) });
    if (!session) {
      return reply.code(401).send({ message: "Sign in first" });
    }
    if (!roles.includes(session.user.role as Role)) {
      return reply.code(403).send({ message: "You don't have permission to do this" });
    }
  };
}
