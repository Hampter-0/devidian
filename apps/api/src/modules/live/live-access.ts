import { allows, type SessionUser } from "@devidian/shared";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { FindVault } from "../vault/vault-home.js";
import type { LiveRepository } from "./live.repository.js";

interface LiveAccessParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  vaultOf: FindVault;
  chats: Pick<ChatRooms, "find">;
  live: Pick<LiveRepository, "note">;
}

// They only tell that something changed, not what.
const EVERYONES = new Set(["workspace", "tasks", "vaults"]);

type Viewer = Pick<SessionUser, "id" | "role">;

export function createLiveAccess({ projects, vaultOf, chats, live }: LiveAccessParts) {
  // What someone may do with a note.
  async function levelOf(viewer: Viewer, noteId: string) {
    const note = await live.note(noteId);
    if (!note || viewer.role === "guest") {
      return undefined;
    }
    const room = await vaultOf({ actor: viewer, place: { kind: "vault", id: note.vaultId } });
    return room?.levelOf(note);
  }

  async function canWatch(viewer: Viewer, place: string) {
    const [kind = "", id = ""] = place.split(":");
    if (EVERYONES.has(kind)) {
      return true;
    }
    // Guests only see what is shared with them directly.
    if (viewer.role === "guest") {
      return false;
    }
    if (kind === "note" || kind === "canvas") {
      return (await levelOf(viewer, id)) !== undefined;
    }
    if (kind === "chat") {
      return (await chats.find(viewer.id, id)) !== undefined;
    }
    return (await projects.findVisible(viewer.id, id)) !== undefined;
  }

  return {
    // Undefined for a text they can't see, or that people can't write in together.
    mayWrite: async (viewer: Viewer, place: string) => {
      const [kind, id = ""] = place.split(":");
      if (kind === "sticky") {
        return (await canWatch(viewer, place)) || undefined;
      }
      if (kind !== "note") {
        return undefined;
      }
      const level = await levelOf(viewer, id);
      return level && allows(level, "editor");
    },
    // Which of these places this person may hear about.
    allowed: async (viewer: Viewer, places: string[]) => {
      const answers = await Promise.all(places.map((place) => canWatch(viewer, place)));
      return places.filter((_, index) => answers[index]);
    },
  };
}

export type LiveAccess = ReturnType<typeof createLiveAccess>;
