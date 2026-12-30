import { updateTwoFactorPolicySchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { TwoFactorService } from "./two-factor.service.js";

export function registerTwoFactorRoutes(
  app: FastifyInstance,
  twoFactor: TwoFactorService,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };
  const settingUp = {
    preHandler: requireRole(auth, ["owner", "admin", "member", "guest"], { settingUp: true }),
  };

  app.get("/api/account/two-factor", settingUp, (request) =>
    twoFactor.status(signedInUser(request).id),
  );

  app.get("/api/two-factor-policy", adminsOnly, () => twoFactor.policy());

  app.put("/api/two-factor-policy", adminsOnly, async (request, reply) => {
    const body = updateTwoFactorPolicySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await twoFactor.setRequired(signedInUser(request), body.data.required);
    if (result === "set-up-first") {
      return reply
        .code(409)
        .send({ message: "Set up two-step verification for your own account first" });
    }
    return twoFactor.policy();
  });
}
