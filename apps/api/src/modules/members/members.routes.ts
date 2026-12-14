import { addUserSchema, updateMemberSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { MemberChange, MembersService } from "./members.service.js";

interface IdParams {
  Params: { id: string };
}

function sendChange(reply: FastifyReply, result: MemberChange) {
  if (result === "not-found") {
    return reply.code(404).send({ message: "Member not found" });
  }
  if (result === "forbidden") {
    return reply.code(403).send({ message: "You can't change this member" });
  }
  return reply.code(204).send();
}

export function registerMembersRoutes(app: FastifyInstance, members: MembersService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/members", membersOnly, () => members.list());

  app.post("/api/members", adminsOnly, async (request, reply) => {
    const body = addUserSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await members.add(signedInUser(request), body.data);
    if (result === "forbidden") {
      return reply.code(403).send({ message: "Only the owner can add admins" });
    }
    if (result === "email-taken") {
      return reply.code(409).send({ message: "There is already an account with this email" });
    }
    return reply.code(201).send(result);
  });

  app.patch<IdParams>("/api/members/:id", adminsOnly, async (request, reply) => {
    const body = updateMemberSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await members.changeRole(
      signedInUser(request),
      request.params.id,
      body.data.role,
    );
    return sendChange(reply, result);
  });

  app.delete<IdParams>("/api/members/:id", adminsOnly, async (request, reply) => {
    const result = await members.remove(signedInUser(request), request.params.id);
    return sendChange(reply, result);
  });
}
