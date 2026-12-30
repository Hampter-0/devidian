import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole } from "../auth/require-role.js";
import type { UpdatesService } from "./updates.service.js";

export function registerUpdatesRoutes(app: FastifyInstance, updates: UpdatesService, auth: Auth) {
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  app.get("/api/updates", adminsOnly, () => updates.status());

  app.post("/api/updates/check", adminsOnly, () => updates.check());
}
