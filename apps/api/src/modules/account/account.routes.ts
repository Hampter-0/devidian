import { changeEmailSchema, resetPasswordSchema, updateProfileSchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import { toFetchHeaders } from "../auth/fetch-headers.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import { sendImage } from "../../uploads/send-image.js";
import type { AccountService } from "./account.service.js";
import { AVATAR_ROUTE } from "./avatar.js";

const UNSUPPORTED = { message: "Upload a PNG, JPG or WebP image" };

export function registerAccountRoutes(
  app: FastifyInstance,
  account: AccountService,
  storage: ImageStorage,
  auth: Auth,
) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };

  // They choose a password first, and set up two-step verification after that.
  const starting = {
    preHandler: requireRole(auth, ["owner", "admin", "member", "guest"], { settingUp: true }),
  };

  app.post("/api/account/first-password", starting, async (request, reply) => {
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

  app.patch("/api/account/profile", signedIn, async (request, reply) => {
    const body = updateProfileSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    await account.updateProfile(signedInUser(request).id, body.data);
    return reply.code(204).send();
  });

  app.put("/api/account/avatar", signedIn, async (request, reply) => {
    if (!Buffer.isBuffer(request.body)) {
      return reply.code(415).send(UNSUPPORTED);
    }
    const result = await account.setAvatar(signedInUser(request).id, request.body);
    if (result === "unsupported-type") {
      return reply.code(415).send(UNSUPPORTED);
    }
    return reply.code(204).send();
  });

  app.delete("/api/account/avatar", signedIn, async (request, reply) => {
    await account.removeAvatar(signedInUser(request).id);
    return reply.code(204).send();
  });

  app.get<{ Params: { file: string } }>(`${AVATAR_ROUTE}/:file`, signedIn, (request, reply) =>
    sendImage(reply, storage, request.params.file),
  );

  app.post("/api/account/password", signedIn, async (request, reply) => {
    const body = resetPasswordSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const headers = toFetchHeaders(request.headers);
    const result = await account.setPassword(headers, body.data.password);
    if (result === "already-set") {
      return reply.code(409).send({ message: "You already have a password" });
    }
    if (result === "sign-in-again") {
      return reply.code(403).send({ message: "Sign in again to set a password" });
    }
    return reply.code(204).send();
  });

  app.post("/api/account/email", signedIn, async (request, reply) => {
    const body = changeEmailSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const result = await account.changeEmail(toFetchHeaders(request.headers), body.data);
    if (result === "wrong-password") {
      return reply.code(403).send({ message: "That's not your password" });
    }
    if (result === "same-email") {
      return reply.code(400).send({ message: "That's already your email" });
    }
    return reply.code(202).send();
  });
}
