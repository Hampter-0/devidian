import type { Database } from "@devidian/db";
import type { Env } from "./config/env.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";
import { generateSetupCode } from "./modules/setup/setup-code.js";
import { createSetupRepository } from "./modules/setup/setup.repository.js";
import { createSetupService, type SetupService } from "./modules/setup/setup.service.js";
import { createLogoStorage, type LogoStorage } from "./modules/workspace/logo-storage.js";
import { createWorkspaceRepository } from "./modules/workspace/workspace.repository.js";
import {
  createWorkspaceService,
  type WorkspaceService,
} from "./modules/workspace/workspace.service.js";

export interface Services {
  auth: Auth;
  health: HealthService;
  setup: SetupService;
  workspace: WorkspaceService;
  logoStorage: LogoStorage;
}

export function createServices(db: Database, env: Env): Services {
  const logoStorage = createLogoStorage(env.DATA_DIR);

  return {
    auth: createAuth(db, env),
    health: createHealthService(createHealthRepository(db)),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
    workspace: createWorkspaceService(createWorkspaceRepository(db), logoStorage),
    logoStorage,
  };
}
