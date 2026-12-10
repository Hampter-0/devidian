import type { Database } from "@devidian/db";
import type { Env } from "./config/env.js";
import { createLogger, type Logger } from "./config/logger.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createAuthEmails } from "./modules/email/auth-emails.js";
import { createMailer } from "./modules/email/create-mailer.js";
import type { Mailer } from "./modules/email/mailer.js";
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

export function createServices(
  db: Database,
  env: Env,
  logger: Logger = createLogger(env),
  mailer: Mailer = createMailer(env, logger),
): Services {
  const logoStorage = createLogoStorage(env.DATA_DIR);
  const workspace = createWorkspaceService(createWorkspaceRepository(db), logoStorage);

  return {
    auth: createAuth(db, env, createAuthEmails(mailer, workspace, env)),
    health: createHealthService(createHealthRepository(db)),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
    workspace,
    logoStorage,
  };
}
