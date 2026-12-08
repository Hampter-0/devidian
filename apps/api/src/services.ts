import type { Database } from "@devidian/db";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";

export interface Services {
  health: HealthService;
}

export function createServices(db: Database): Services {
  return {
    health: createHealthService(createHealthRepository(db)),
  };
}
