import { changeNotificationsSchema, inboxQuerySchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { InboxService } from "./inbox.service.js";

export function registerInboxRoutes(app: FastifyInstance, inbox: InboxService, auth: Auth) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  app.get("/api/inbox", signedIn, async (request, reply) => {
    const query = inboxQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ message: z.prettifyError(query.error) });
    }
    return inbox.list(signedInUser(request), query.data);
  });

  app.get("/api/inbox/unread", signedIn, async (request) => inbox.unread(signedInUser(request)));

  app.patch("/api/inbox", signedIn, async (request, reply) => {
    const body = changeNotificationsSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    await inbox.change(signedInUser(request), body.data);
    return reply.code(204).send();
  });

  app.post("/api/inbox/archive-all", signedIn, async (request) => ({
    ids: await inbox.archiveAll(signedInUser(request)),
  }));
}
