import { setupCodeSchema, setupSchema } from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { SetupResult, SetupService } from "./setup.service.js";

function sendResult(reply: FastifyReply, result: SetupResult, successCode: number) {
  if (result === "already-complete") {
    return reply.code(404).send({ message: "Setup is already complete" });
  }
  if (result === "invalid-code") {
    return reply.code(401).send({ message: "Invalid setup code" });
  }
  return reply.code(successCode).send();
}

function sendInvalidBody(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function registerSetupRoutes(app: FastifyInstance, setup: SetupService) {
  app.get("/api/setup", () => setup.status());

  app.post("/api/setup/verify", async (request, reply) => {
    const body = setupCodeSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    return sendResult(reply, await setup.verifyCode(body.data.code), 204);
  });

  app.post("/api/setup", async (request, reply) => {
    const body = setupSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    return sendResult(reply, await setup.complete(body.data), 201);
  });
}
