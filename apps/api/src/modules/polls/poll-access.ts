import { allows, type Person, type SessionUser } from "@devidian/shared";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { LiveHub } from "../live/live-hub.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { FindVault } from "../vault/vault-home.js";
import type { PollHome, PollsRepository } from "./polls.repository.js";

interface PollAccessParts {
  polls: Pick<PollsRepository, "home">;
  projects: Pick<ProjectsRepository, "findVisible">;
  chats: Pick<ChatRooms, "find" | "of">;
  vaultOf: FindVault;
  hub: Pick<LiveHub, "changed" | "talked">;
}

export interface OpenPoll {
  home: PollHome;
  // Change, close and remove it. A decision belongs to everyone in the project.
  mayEdit: boolean;
  // Lets the others know that it changed; `from` is the page that did it.
  tell: (from: string | undefined) => void;
}

export function createPollAccess({ polls, projects, chats, vaultOf, hub }: PollAccessParts) {
  async function levelOf(actor: SessionUser, note: NonNullable<PollHome["note"]>) {
    const room = await vaultOf({ actor, place: { kind: "vault", id: note.vaultId } });
    return room?.levelOf(note);
  }

  return {
    // Undefined for a poll they can't see.
    open: async (actor: SessionUser, id: string): Promise<OpenPoll | undefined> => {
      const home = await polls.home(id);
      if (!home) {
        return undefined;
      }
      const { projectKey, roomId, note } = home;
      const isAuthor = home.authorId === actor.id;
      if (projectKey) {
        const seen = await projects.findVisible(actor.id, projectKey);
        return (
          seen && {
            home,
            mayEdit: true,
            tell: (from) => {
              hub.changed([`project:${projectKey}`], { from });
            },
          }
        );
      }
      if (note) {
        const level = await levelOf(actor, note);
        return (
          level && {
            home,
            mayEdit: isAuthor || allows(level, "editor"),
            tell: (from) => {
              hub.changed([`note:${note.id}`], { from });
            },
          }
        );
      }
      const room = roomId && (await chats.find(actor.id, roomId));
      if (!room) {
        return undefined;
      }
      return {
        home,
        mayEdit: isAuthor,
        tell: () => {
          hub.talked(
            room.people.map((one) => one.id),
            room.id,
          );
        },
      };
    },
    peopleIn: async (actor: SessionUser, projectKey: string): Promise<Person[]> => {
      const rooms = await chats.of(actor.id);
      return rooms.find(({ project }) => project?.key === projectKey)?.people ?? [];
    },
  };
}

export type PollAccess = ReturnType<typeof createPollAccess>;
