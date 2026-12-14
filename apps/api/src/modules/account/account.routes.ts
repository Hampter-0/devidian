import { resetPasswordSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { AccountService } from "./account.service.js";

export function registerAccountRoutes(app: FastifyInstance, account: AccountService, auth: Auth) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  app.post("/api/account/first-password", signedIn, async (request, reply) => {
    const body = resetPasswordSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await account.chooseFirstPassword(signedInUser(request).id, body.data.password);
    if (result === "not-needed") {
      return reply.code(409).send({ message: "Your password is already set" });
    }
    return reply.code(204).send();
  });
}
