import type { Role, SessionUser } from "@devidian/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";
import { toFetchHeaders } from "./fetch-headers.js";

const signedIn = new WeakMap<FastifyRequest, { user: SessionUser; sessionId: string }>();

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
    signedIn.set(request, { user, sessionId: session.session.id });
  };
}

function signedInAs(request: FastifyRequest) {
  const found = signedIn.get(request);
  if (!found) {
    throw new Error("Asked who is signed in on a route without requireRole");
  }
  return found;
}

// Both are only valid inside a route guarded by requireRole.
export const signedInUser = (request: FastifyRequest) => signedInAs(request).user;
export const signedInSession = (request: FastifyRequest) => signedInAs(request).sessionId;
