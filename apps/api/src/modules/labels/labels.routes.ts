import { createLabelSchema, updateLabelSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { LabelResult, LabelsService } from "./labels.service.js";

interface ProjectParams {
  Params: { key: string };
}

interface LabelParams {
  Params: { key: string; id: string };
}

const labelId = z.uuid();
const NOT_FOUND = { message: "Label not found" };

function sendLabel(reply: FastifyReply, result: LabelResult, notFound: object, code = 200) {
  if (!result) {
    return reply.code(404).send(notFound);
  }
  if (result === "duplicate") {
    return reply.code(409).send({ message: "There is already a label with that name" });
  }
  return reply.code(code).send(result);
}

export function registerLabelsRoutes(app: FastifyInstance, labels: LabelsService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/labels";

  app.get<ProjectParams>(path, membersOnly, async (request, reply) => {
    const list = await labels.list(signedInUser(request), request.params.key);
    if (!list) {
      return reply.code(404).send({ message: "Project not found" });
    }
    return list;
  });

  app.post<ProjectParams>(path, membersOnly, async (request, reply) => {
    const body = createLabelSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const created = await labels.create(signedInUser(request), request.params.key, body.data);
    return sendLabel(reply, created, { message: "Project not found" }, 201);
  });

  app.patch<LabelParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const body = updateLabelSchema.safeParse(request.body);
    if (!labelId.safeParse(request.params.id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const { key, id } = request.params;
    return sendLabel(
      reply,
      await labels.update(signedInUser(request), key, id, body.data),
      NOT_FOUND,
    );
  });

  app.delete<LabelParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const valid = labelId.safeParse(id).success;
    if (!valid || !(await labels.remove(signedInUser(request), key, id))) {
      return reply.code(404).send(NOT_FOUND);
    }
    return reply.code(204).send();
  });
}
