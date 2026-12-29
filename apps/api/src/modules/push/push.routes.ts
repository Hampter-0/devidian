import { addPushDeviceSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInSession, signedInUser } from "../auth/require-role.js";
import type { PushService } from "./push.service.js";

export function registerPushRoutes(app: FastifyInstance, push: PushService, auth: Auth) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  app.get("/api/push", signedIn, (request) =>
    push.page(signedInUser(request), signedInSession(request)),
  );

  // About the device that asks.
  app.put("/api/push/device", signedIn, async (request, reply) => {
    const body = addPushDeviceSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    await push.add(signedInUser(request), signedInSession(request), body.data);
    return reply.code(204).send();
  });

  app.delete("/api/push/device", signedIn, async (request, reply) => {
    await push.remove(signedInSession(request));
    return reply.code(204).send();
  });

  app.post("/api/push/test", signedIn, async (request, reply) => {
    if (await push.test(signedInUser(request), signedInSession(request))) {
      return reply.code(204).send();
    }
    return reply.code(502).send({ message: "The notification could not be delivered" });
  });
}
