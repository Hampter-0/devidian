import { createSectionSchema, updateSectionSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { SectionsService } from "./sections.service.js";

interface ProjectParams {
  Params: { key: string };
}

interface SectionParams {
  Params: { key: string; id: string };
}

const sectionId = z.uuid();
const NOT_FOUND = { message: "Section not found" };

export function registerSectionsRoutes(
  app: FastifyInstance,
  sections: SectionsService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/sections";

  app.get<ProjectParams>(path, membersOnly, async (request, reply) => {
    const list = await sections.list(signedInUser(request), request.params.key);
    if (!list) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return list;
  });

  app.post<ProjectParams>(path, membersOnly, async (request, reply) => {
    const body = createSectionSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const created = await sections.create(signedInUser(request), request.params.key, body.data);
    if (!created) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return reply.code(201).send(created);
  });

  app.patch<SectionParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const body = updateSectionSchema.safeParse(request.body);
    if (!sectionId.safeParse(request.params.id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { key, id } = request.params;
    const updated = await sections.update(signedInUser(request), key, id, body.data);
    if (!updated) {
      return reply.code(404).send(NOT_FOUND);
    }
    return updated;
  });

  app.delete<SectionParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const valid = sectionId.safeParse(id).success;
    if (!valid || !(await sections.remove(signedInUser(request), key, id))) {
      return reply.code(404).send(NOT_FOUND);
    }
    return reply.code(204).send();
  });
}
