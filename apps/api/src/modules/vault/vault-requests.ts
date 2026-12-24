import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { signedInUser } from "../auth/require-role.js";
import type { VaultPlace, VaultScope } from "./vault-home.js";
import type { VaultProblem } from "./vault-rules.js";

export interface VaultParams {
  Params: { key?: string; teamId?: string; vaultId?: string };
}

export interface ItemParams {
  Params: { key?: string; teamId?: string; vaultId?: string; id: string };
}

const uuid = z.uuid();

const PROBLEMS: Record<VaultProblem, { code: number; message: string }> = {
  "not-found": { code: 404, message: "Not found" },
  forbidden: { code: 403, message: "You can't change this" },
  "title-taken": { code: 409, message: "There is already a note with this name" },
  changed: { code: 409, message: "This note was changed somewhere else" },
  "invalid-folder": { code: 400, message: "It can't go in that folder" },
};

export function send(reply: FastifyReply, result: object | VaultProblem, successCode = 200) {
  if (typeof result !== "string") {
    return reply.code(successCode).send(result);
  }
  const { code, message } = PROBLEMS[result];
  return reply.code(code).send({ message });
}

export function sendDone(reply: FastifyReply, problem: VaultProblem | undefined) {
  if (problem) {
    return send(reply, problem);
  }
  return reply.code(204).send();
}

export async function idIsValid(request: FastifyRequest, reply: FastifyReply) {
  const { id, commentId = id } = request.params as { id: string; commentId?: string };
  if (!uuid.safeParse(id).success || !uuid.safeParse(commentId).success) {
    await send(reply, "not-found");
  }
}

export type PlaceOf = (params: VaultParams["Params"]) => VaultPlace;

// Reads whose vault a request is about from its address.
export function scopeReader(placeOf: PlaceOf) {
  return (request: FastifyRequest<VaultParams>): VaultScope => ({
    actor: signedInUser(request),
    place: placeOf(request.params),
  });
}

export function parsed<T extends z.ZodType>(schema: T, value: unknown, reply: FastifyReply) {
  const result = schema.safeParse(value);
  if (!result.success) {
    void reply.code(400).send({ message: z.prettifyError(result.error) });
    return undefined;
  }
  return result.data;
}
