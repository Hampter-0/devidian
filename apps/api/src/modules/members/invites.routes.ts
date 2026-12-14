import { acceptInviteSchema, createInviteSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { inviteCookie } from "./invite-cookie.js";
import type { InvitesService } from "./invites.service.js";

interface IdParams {
  Params: { id: string };
}
interface TokenParams {
  Params: { token: string };
}

const INVALID_INVITE = "This invite is no longer valid. Ask for a new one.";

export function registerInvitesRoutes(
  app: FastifyInstance,
  invites: InvitesService,
  auth: Auth,
  secureCookies: boolean,
) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/invites", adminsOnly, () => invites.listPending());

  app.post("/api/invites", adminsOnly, async (request, reply) => {
    const body = createInviteSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await invites.create(signedInUser(request), body.data);
    if (result === "forbidden") {
      return reply.code(403).send({ message: "Only the owner can invite admins" });
    }
    if (result === "already-member") {
      return reply.code(409).send({ message: "This person is already a member" });
    }
    return reply.code(201).send(result);
  });

  app.delete<IdParams>("/api/invites/:id", adminsOnly, async (request, reply) => {
    if (!(await invites.revoke(request.params.id))) {
      return reply.code(404).send({ message: "Invite not found" });
    }
    return reply.code(204).send();
  });

  app.get<TokenParams>("/api/join/:token", async (request, reply) => {
    const preview = await invites.preview(request.params.token);
    if (!preview) {
      return reply.code(404).send({ message: INVALID_INVITE });
    }
    return preview;
  });

  app.post<TokenParams>("/api/join/:token", async (request, reply) => {
    const body = acceptInviteSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await invites.accept(request.params.token, body.data);
    if (result === "invalid") {
      return reply.code(404).send({ message: INVALID_INVITE });
    }
    if (result === "email-taken") {
      return reply.code(409).send({ message: "There is already an account with this email" });
    }
    return reply.code(201).send({ ok: true });
  });

  // Called right before "Continue with GitHub"; the auth callback reads the cookie.
  app.post<TokenParams>("/api/join/:token/github", async (request, reply) => {
    if (!(await invites.preview(request.params.token))) {
      return reply.code(404).send({ message: INVALID_INVITE });
    }
    return reply
      .header("set-cookie", inviteCookie(request.params.token, secureCookies))
      .code(204)
      .send();
  });
}
