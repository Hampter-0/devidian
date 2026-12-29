import { registerSchema, updateRegistrationSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { RegisterResult, RegistrationService } from "./registration.service.js";

const REFUSALS: Record<Exclude<RegisterResult, "ok">, { code: number; message: string }> = {
  closed: { code: 403, message: "You need an invite to join" },
  "wrong-domain": { code: 403, message: "You can't register with this email address" },
  "too-many": { code: 429, message: "Too many people are registering. Try again in an hour." },
};

export function registerRegistrationRoutes(
  app: FastifyInstance,
  registration: RegistrationService,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  // Public: the login page needs it.
  app.get("/api/registration", () => registration.get());

  app.put("/api/registration", adminsOnly, async (request, reply) => {
    const body = updateRegistrationSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return registration.update(body.data);
  });

  app.post("/api/registration", async (request, reply) => {
    const body = registerSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await registration.register(body.data.email);
    if (result !== "ok") {
      const { code, message } = REFUSALS[result];
      return reply.code(code).send({ message });
    }
    return reply.code(202).send({ ok: true });
  });
}
