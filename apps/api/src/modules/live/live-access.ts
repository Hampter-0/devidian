import type { SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { VaultAccess } from "../vault/vault-access.js";
import type { LiveRepository } from "./live.repository.js";

interface LiveAccessParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  vaultAccess: VaultAccess;
  live: Pick<LiveRepository, "note">;
}

type Viewer = Pick<SessionUser, "id" | "role">;

export function createLiveAccess({ projects, vaultAccess, live }: LiveAccessParts) {
  async function canWatch(viewer: Viewer, place: string) {
    const [kind = "", id = ""] = place.split(":");
    if (kind === "workspace" || kind === "tasks") {
      return true;
    }
    // Guests only see what is shared with them directly.
    if (viewer.role === "guest") {
      return false;
    }
    if (kind === "note") {
      const ref = await live.note(id);
      return ref !== undefined && (await vaultAccess.visible(viewer.id, [ref])).size > 0;
    }
    return (await projects.findVisible(viewer.id, id)) !== undefined;
  }

  return {
    // Which of these places this person may hear about.
    allowed: async (viewer: Viewer, places: string[]) => {
      const answers = await Promise.all(places.map((place) => canWatch(viewer, place)));
      return places.filter((_, index) => answers[index]);
    },
  };
}

export type LiveAccess = ReturnType<typeof createLiveAccess>;
