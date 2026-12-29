import { API_TOKEN_PREFIX, type ApiTokenAccess } from "@devidian/shared";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { setSignedIn } from "../auth/require-role.js";
import type { ApiTokensService } from "./api-tokens.service.js";
import { tokenOpens } from "./token-rules.js";

const accesses = new WeakMap<FastifyRequest, ApiTokenAccess>();

export const tokenAccess = (request: FastifyRequest) => accesses.get(request) ?? "read";

// The token of a request; undefined when it comes with something else, such as a cookie.
export function bearerToken(header: string | undefined) {
  const token = /^bearer +(\S+)$/i.exec(header ?? "")?.[1];
  if (!token?.startsWith(API_TOKEN_PREFIX)) {
    return undefined;
  }
  return token;
}

function problemWith(route: string, method: string, access: ApiTokenAccess) {
  if (tokenOpens(route, method, access)) {
    return undefined;
  }
  if (tokenOpens(route, method, "write")) {
    return "This token can only read";
  }
  return "Tokens can't be used for this";
}

export function refuseToken(reply: FastifyReply, message: string) {
  return reply.code(401).header("www-authenticate", "Bearer").send({ message });
}

// Before the routes, which then find someone who is signed in already.
export function registerTokenSignIn(app: FastifyInstance, tokens: ApiTokensService) {
  app.addHook("onRequest", async (request, reply) => {
    const token = bearerToken(request.headers.authorization);
    const route = request.routeOptions.url;
    if (!token || !route) {
      return;
    }
    const owner = await tokens.ownerOf(token);
    if (!owner) {
      return refuseToken(reply, "This token doesn't work, or not anymore");
    }
    const problem = problemWith(route, request.method, owner.access);
    if (problem) {
      return reply.code(403).send({ message: problem });
    }
    accesses.set(request, owner.access);
    setSignedIn(request, { user: owner.user, sessionId: null });
  });
}
