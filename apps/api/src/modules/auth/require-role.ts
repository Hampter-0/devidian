import type { Role, SessionUser } from "@devidian/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";
import { toFetchHeaders } from "./fetch-headers.js";

const signedInUsers = new WeakMap<FastifyRequest, SessionUser>();

export function requireRole(auth: Auth, roles: readonly Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await auth.api.getSession({ headers: toFetchHeaders(request.headers) });
    if (!session) {
      return reply.code(401).send({ message: "Sign in first" });
    }
    const user = {
      ...session.user,
      role: session.user.role as Role,
      twoFactorEnabled: session.user.twoFactorEnabled === true,
    };
    if (!roles.includes(user.role)) {
      return reply.code(403).send({ message: "You don't have permission to do this" });
    }
    signedInUsers.set(request, user);
  };
}

// Only valid inside a route guarded by requireRole.
export function signedInUser(request: FastifyRequest) {
  const user = signedInUsers.get(request);
  if (!user) {
    throw new Error("signedInUser() used on a route without requireRole");
  }
  return user;
}
