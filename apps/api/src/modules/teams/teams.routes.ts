import { teamMembersSchema, teamNameSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { TeamResult, TeamsService } from "./teams.service.js";

interface IdParams {
  Params: { id: string };
}

function sendTeam(reply: FastifyReply, result: TeamResult, successCode = 200) {
  if (result === "not-found") {
    return reply.code(404).send({ message: "Team not found" });
  }
  if (result === "name-taken") {
    return reply.code(409).send({ message: "There is already a team with this name" });
  }
  return reply.code(successCode).send(result);
}

export function registerTeamsRoutes(app: FastifyInstance, teams: TeamsService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/teams", membersOnly, () => teams.list());

  app.post("/api/teams", adminsOnly, async (request, reply) => {
    const body = teamNameSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendTeam(reply, await teams.create(body.data.name), 201);
  });

  app.patch<IdParams>("/api/teams/:id", adminsOnly, async (request, reply) => {
    const body = teamNameSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendTeam(reply, await teams.rename(request.params.id, body.data.name));
  });

  app.put<IdParams>("/api/teams/:id/members", adminsOnly, async (request, reply) => {
    const body = teamMembersSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return sendTeam(reply, await teams.setMembers(request.params.id, body.data.userIds));
  });

  app.delete<IdParams>("/api/teams/:id", adminsOnly, async (request, reply) => {
    if (!(await teams.remove(request.params.id))) {
      return reply.code(404).send({ message: "Team not found" });
    }
    return reply.code(204).send();
  });
}
