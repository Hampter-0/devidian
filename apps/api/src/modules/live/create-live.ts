import type { Database } from "@devidian/db";
import { createLiveAccess } from "./live-access.js";
import { createLiveHub, type LiveHub } from "./live-hub.js";
import { createLiveTexts } from "./live-texts.js";
import { createLiveRepository } from "./live.repository.js";

type AccessParts = Omit<Parameters<typeof createLiveAccess>[0], "live">;

export function createLive(db: Database, parts: AccessParts, hub: LiveHub = createLiveHub()) {
  const repository = createLiveRepository(db);
  return {
    hub,
    texts: createLiveTexts(),
    repository,
    access: createLiveAccess({ ...parts, live: repository }),
  };
}

export type Live = ReturnType<typeof createLive>;
