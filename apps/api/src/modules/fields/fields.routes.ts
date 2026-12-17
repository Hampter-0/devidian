import {
  createFieldSchema,
  referenceSourceSchema,
  setFieldValueSchema,
  updateFieldSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { FieldValuesService } from "./field-values.service.js";
import type { FieldResult, FieldsService } from "./fields.service.js";

interface ProjectParams {
  Params: { key: string };
}

interface ProjectFieldParams {
  Params: { key: string; fieldId: string };
}

interface FieldParams {
  Params: { fieldId: string };
}

interface ValueParams {
  Params: { key: string; number: string; fieldId: string };
}

const fieldId = z.uuid();
const taskNumber = z.coerce.number().int().positive();
const libraryQuery = z.object({ q: z.string().trim().max(100).default("") });
const choicesQuery = libraryQuery.extend({ source: referenceSourceSchema });
const NOT_FOUND = { message: "Field not found" };

function sendResult(reply: FastifyReply, result: object | undefined, notFound: object, code = 200) {
  if (!result) {
    return reply.code(404).send(notFound);
  }
  if ("error" in result) {
    return reply.code(400).send({ message: result.error });
  }
  return reply.code(code).send(result);
}

function badRequest(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerFieldsRoutes(
  app: FastifyInstance,
  fields: FieldsService,
  values: FieldValuesService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/fields";

  app.get<ProjectParams>(path, membersOnly, async (request, reply) => {
    const list = await fields.list(signedInUser(request), request.params.key);
    return sendResult(reply, list, { message: "Project not found" });
  });

  app.post<ProjectParams>(path, membersOnly, async (request, reply) => {
    const body = createFieldSchema.safeParse(request.body);
    if (!body.success) {
      return badRequest(reply, body.error);
    }
    const created = await fields.create(signedInUser(request), request.params.key, body.data);
    return sendResult(reply, created, { message: "Project not found" }, 201);
  });

  app.put<ProjectFieldParams>(`${path}/:fieldId`, membersOnly, async (request, reply) => {
    const { key, fieldId: id } = request.params;
    if (!fieldId.safeParse(id).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    const added: FieldResult = await fields.add(signedInUser(request), key, id);
    return sendResult(reply, added, NOT_FOUND);
  });

  app.delete<ProjectFieldParams>(`${path}/:fieldId`, membersOnly, async (request, reply) => {
    const { key, fieldId: id } = request.params;
    const valid = fieldId.safeParse(id).success;
    if (!valid || !(await fields.remove(signedInUser(request), key, id))) {
      return reply.code(404).send(NOT_FOUND);
    }
    return reply.code(204).send();
  });

  app.patch<FieldParams>("/api/fields/:fieldId", membersOnly, async (request, reply) => {
    const body = updateFieldSchema.safeParse(request.body);
    if (!fieldId.safeParse(request.params.fieldId).success) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (!body.success) {
      return badRequest(reply, body.error);
    }
    const id = request.params.fieldId;
    return sendResult(reply, await fields.update(signedInUser(request), id, body.data), NOT_FOUND);
  });

  app.get("/api/fields/library", membersOnly, async (request, reply) => {
    const query = libraryQuery.safeParse(request.query);
    if (!query.success) {
      return badRequest(reply, query.error);
    }
    return fields.library(query.data.q);
  });

  app.get("/api/fields/choices", membersOnly, async (request, reply) => {
    const query = choicesQuery.safeParse(request.query);
    if (!query.success) {
      return badRequest(reply, query.error);
    }
    return values.choices(signedInUser(request), query.data.source, query.data.q);
  });

  app.put<ValueParams>(
    "/api/projects/:key/tasks/:number/fields/:fieldId",
    membersOnly,
    async (request, reply) => {
      const body = setFieldValueSchema.safeParse(request.body);
      const number = taskNumber.safeParse(request.params.number);
      const { key, fieldId: id } = request.params;
      if (!number.success || !fieldId.safeParse(id).success) {
        return reply.code(404).send({ message: "Task not found" });
      }
      if (!body.success) {
        return badRequest(reply, body.error);
      }
      const target = { key, number: number.data, fieldId: id };
      const result = await values.set(signedInUser(request), target, body.data.value);
      return sendResult(reply, result, { message: "Task or field not found" });
    },
  );
}
