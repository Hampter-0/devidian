import { searchQuerySchema } from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { SearchService } from "./search.service.js";

export function registerSearchRoutes(app: FastifyInstance, search: SearchService, auth: Auth) {
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };

  app.get("/api/search", membersOnly, async (request, reply) => {
    const query = searchQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ message: z.prettifyError(query.error) });
    }
    return search.search(signedInUser(request), query.data.q);
  });
}
