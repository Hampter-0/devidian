import type { FastifyInstance } from "fastify";
import type { HealthService } from "./health.service.js";

export function registerHealthRoutes(app: FastifyInstance, health: HealthService) {
  app.get("/health", async (_request, reply) => {
    const report = await health.check();

    if (report.status !== "ok") {
      // lets Docker and load balancers mark the container unhealthy
      return reply.code(503).send(report);
    }

    return report;
  });
}
