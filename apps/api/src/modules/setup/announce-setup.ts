import type { FastifyBaseLogger } from "fastify";
import type { SetupService } from "./setup.service.js";

export async function announceSetup(setup: SetupService, log: FastifyBaseLogger, appUrl: string) {
  const { required } = await setup.status();
  if (!required) {
    return;
  }
  log.warn(
    { setupCode: setup.code },
    `Devidian is not set up yet. Open ${appUrl}/setup and enter setup code ${setup.code}`,
  );
}
