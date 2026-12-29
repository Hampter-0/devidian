import type { FastifyReply } from "fastify";
import { z } from "zod";
import { RepositoryProblem } from "./explained.js";
import { RepoHostError } from "./repo-host.js";

export async function answer(
  reply: FastifyReply,
  work: () => Promise<object | undefined>,
  code = 200,
) {
  try {
    const result = await work();
    if (!result) {
      return await reply.code(404).send({ message: "Not found" });
    }
    return await reply.code(code).send(result);
  } catch (error) {
    if (error instanceof RepositoryProblem) {
      return reply.code(error.code).send({ message: error.message });
    }
    if (error instanceof RepoHostError) {
      return reply.code(409).send({ message: error.message });
    }
    throw error;
  }
}

export function refuse(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}
