import {
  saveProjectRoleSchema,
  setProjectRolesSchema,
  updateProjectRoleSchema,
  type ProjectRole,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ProjectRolesService } from "./project-roles.service.js";

interface IdParams {
  Params: { id: string };
}

interface PersonParams {
  Params: { key: string; userId: string };
}

function sendRole(reply: FastifyReply, result: ProjectRole | "duplicate" | undefined, code = 200) {
  if (!result) {
    return reply.code(404).send({ message: "Role not found" });
  }
  if (result === "duplicate") {
    return reply.code(409).send({ message: "There is already a role with that name" });
  }
  return reply.code(code).send(result);
}

function invalid(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerProjectRolesRoutes(
  app: FastifyInstance,
  roles: ProjectRolesService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };
  const known = (id: string) => z.uuid().safeParse(id).success;

  app.get("/api/project-roles", membersOnly, () => roles.list());

  app.post("/api/project-roles", adminsOnly, async (request, reply) => {
    const body = saveProjectRoleSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    return sendRole(reply, await roles.create(body.data), 201);
  });

  app.patch<IdParams>("/api/project-roles/:id", adminsOnly, async (request, reply) => {
    const body = updateProjectRoleSchema.safeParse(request.body);
    if (!body.success) {
      return invalid(reply, body.error);
    }
    if (!known(request.params.id)) {
      return sendRole(reply, undefined);
    }
    return sendRole(reply, await roles.update(request.params.id, body.data));
  });

  app.delete<IdParams>("/api/project-roles/:id", adminsOnly, async (request, reply) => {
    if (!known(request.params.id) || !(await roles.remove(request.params.id))) {
      return sendRole(reply, undefined);
    }
    return reply.code(204).send();
  });

  app.get<{ Params: { key: string } }>(
    "/api/projects/:key/people",
    membersOnly,
    async (request, reply) => {
      const people = await roles.people(signedInUser(request), request.params.key);
      return people ?? reply.code(404).send({ message: "Project not found" });
    },
  );

  app.put<PersonParams>(
    "/api/projects/:key/people/:userId/roles",
    membersOnly,
    async (request, reply) => {
      const { key, userId } = request.params;
      const body = setProjectRolesSchema.safeParse(request.body);
      if (!body.success) {
        return invalid(reply, body.error);
      }
      const saved = await roles.assign(signedInUser(request), key, userId, body.data.roleIds);
      return saved ?? reply.code(404).send({ message: "They aren't in this project" });
    },
  );
}
