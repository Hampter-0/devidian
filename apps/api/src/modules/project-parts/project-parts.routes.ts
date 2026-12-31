import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { ProjectPartsService } from "./project-parts.service.js";

export function registerProjectPartsRoutes(
  app: FastifyInstance,
  parts: ProjectPartsService,
  auth: Auth,
) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  app.get("/api/project-parts", membersOnly, (request) => parts.all(signedInUser(request)));
}
