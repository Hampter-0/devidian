import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { toFetchHeaders } from "../auth/fetch-headers.js";
import { requireRole } from "../auth/require-role.js";
import type { SessionsService } from "./sessions.service.js";

export function registerSessionsRoutes(
  app: FastifyInstance,
  sessions: SessionsService,
  auth: Auth,
) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  app.get("/api/account/sessions", signedIn, (request) =>
    sessions.list(toFetchHeaders(request.headers)),
  );

  app.delete<{ Params: { id: string } }>(
    "/api/account/sessions/:id",
    signedIn,
    async (request, reply) => {
      const result = await sessions.signOut(toFetchHeaders(request.headers), request.params.id);
      if (result === "current") {
        return reply.code(400).send({ message: "Use Sign out to end this session" });
      }
      if (result === "not-found") {
        return reply.code(404).send({ message: "Session not found" });
      }
      return reply.code(204).send();
    },
  );

  app.post("/api/account/sessions/sign-out-others", signedIn, async (request, reply) => {
    await sessions.signOutOthers(toFetchHeaders(request.headers));
    return reply.code(204).send();
  });
}
