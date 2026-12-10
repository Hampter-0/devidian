import type { Database } from "@devidian/db";
import type { Env } from "./config/env.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";

export interface Services {
  auth: Auth;
  health: HealthService;
}

export function createServices(db: Database, env: Env): Services {
  return {
    auth: createAuth(db, env),
    health: createHealthService(createHealthRepository(db)),
  };
}
