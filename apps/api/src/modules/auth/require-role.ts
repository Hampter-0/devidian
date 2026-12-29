import type { Role, SessionUser } from "@devidian/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";
import { toFetchHeaders } from "./fetch-headers.js";

interface SignedIn {
  user: SessionUser;
  // Null for a request with an API token.
  sessionId: string | null;
}

const signedIn = new WeakMap<FastifyRequest, SignedIn>();

export function setSignedIn(request: FastifyRequest, who: SignedIn) {
  signedIn.set(request, who);
}

export function requireRole(auth: Auth, roles: readonly Role[]) {
  async function whoAsks(request: FastifyRequest): Promise<SignedIn | undefined> {
    const known = signedIn.get(request);
    if (known) {
      return known;
    }
    const session = await auth.api.getSession({ headers: toFetchHeaders(request.headers) });
    if (!session) {
      return undefined;
    }
    const user = {
      ...session.user,
      role: session.user.role as Role,
      twoFactorEnabled: session.user.twoFactorEnabled === true,
    };
    return { user, sessionId: session.session.id };
  }

  return async (request: FastifyRequest, reply: FastifyReply) => {
    const who = await whoAsks(request);
    if (!who) {
      return reply.code(401).send({ message: "Sign in first" });
    }
    if (!roles.includes(who.user.role)) {
      return reply.code(403).send({ message: "You don't have permission to do this" });
    }
    signedIn.set(request, who);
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
export function signedInSession(request: FastifyRequest) {
  const { sessionId } = signedInAs(request);
  if (sessionId === null) {
    throw new Error("Asked for the session on a route that is open to tokens");
  }
  return sessionId;
}
