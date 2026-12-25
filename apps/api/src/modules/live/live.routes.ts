import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { Live } from "./create-live.js";
import { announceChanges } from "./live-changes.js";
import { registerLiveSocket } from "./live-socket.js";

interface LiveParts {
  live: Live;
  taskAccess: Pick<TaskAccessRepository, "byRef">;
  auth: Auth;
  origins: string[];
}

// Before the other routes, as it listens to what they save.
export function registerLive(app: FastifyInstance, { live, taskAccess, auth, origins }: LiveParts) {
  announceChanges(app, live.hub, live.repository, taskAccess);
  registerLiveSocket(app, { hub: live.hub, access: live.access, auth, origins });
}
