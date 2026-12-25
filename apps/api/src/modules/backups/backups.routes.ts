import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { BackupsService } from "./backups.service.js";

// A backup has everyone's private projects and notes in it, so there is no way to get one here.
export function registerBackupsRoutes(app: FastifyInstance, backups: BackupsService, auth: Auth) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/backups", adminsOnly, () => backups.status());

  app.post("/api/backups", adminsOnly, async (_request, reply) => {
    if (!(await backups.start())) {
      return reply.code(409).send({ message: "A backup can't be made right now" });
    }
    return reply.code(202).send(await backups.status());
  });
}
