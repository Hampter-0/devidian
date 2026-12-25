import type { Person } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { ChatRoomsRepository } from "./chat-rooms.repository.js";

export interface Room {
  id: string;
  kind: "project" | "team" | "direct";
  name: string;
  project: { key: string; color: string } | null;
  // Everyone who can read along, this person too.
  people: Person[];
}

export interface ChatRooms {
  // Every chat this person can open.
  of: (userId: string) => Promise<Room[]>;
  find: (userId: string, roomId: string) => Promise<Room | undefined>;
}

interface ChatRoomsParts {
  rooms: ChatRoomsRepository;
  projects: Pick<ProjectsRepository, "listVisible">;
  teams: Pick<TeamsRepository, "list">;
}

function namesOf(people: Person[], userId: string) {
  const others = people.filter(({ id }) => id !== userId).map(({ name }) => name);
  return others.join(", ") || "Someone who left";
}

export function createChatRooms({ rooms, projects, teams }: ChatRoomsParts): ChatRooms {
  async function channelsOf(userId: string): Promise<Room[]> {
    const [seen, allTeams, people] = await Promise.all([
      projects.listVisible(userId, false),
      teams.list(),
      rooms.people(),
    ]);
    const mine = allTeams.filter(({ memberIds }) => memberIds.includes(userId));
    const projectIds = seen.map(({ id }) => id);
    const teamIds = mine.map(({ id }) => id);
    let rows = await rooms.channels(projectIds, teamIds);
    if (rows.length < projectIds.length + teamIds.length) {
      await rooms.ensure(projectIds, teamIds);
      rows = await rooms.channels(projectIds, teamIds);
    }

    const among = (ids: string[]) => {
      const wanted = new Set(ids);
      return [...people.values()].filter(({ id }) => wanted.has(id));
    };
    const ofProjects = seen.map(({ id, name, key, color, memberIds, teamIds: linked }) => ({
      id: rows.find(({ projectId }) => projectId === id)?.id,
      kind: "project" as const,
      name,
      project: { key, color },
      people: among([
        ...memberIds,
        ...allTeams.filter((team) => linked.includes(team.id)).flatMap((team) => team.memberIds),
      ]),
    }));
    const ofTeams = mine.map(({ id, name, memberIds }) => ({
      id: rows.find(({ teamId }) => teamId === id)?.id,
      kind: "team" as const,
      name,
      project: null,
      people: among(memberIds),
    }));
    // A project or team can be gone by the time its channel is made.
    return [...ofProjects, ...ofTeams].flatMap(({ id, ...room }) => {
      if (!id) {
        return [];
      }
      return [{ id, ...room }];
    });
  }

  async function directsOf(userId: string): Promise<Room[]> {
    const ids = await rooms.directs(userId);
    if (ids.length === 0) {
      return [];
    }
    const people = await rooms.directPeople(ids);
    return ids.map((id) => {
      const inRoom = people.get(id) ?? [];
      return {
        id,
        kind: "direct" as const,
        name: namesOf(inRoom, userId),
        project: null,
        people: inRoom,
      };
    });
  }

  async function of(userId: string) {
    return (await Promise.all([channelsOf(userId), directsOf(userId)])).flat();
  }

  return {
    of,
    find: async (userId, roomId) => (await of(userId)).find(({ id }) => id === roomId),
  };
}

// The chats these notifications are about, as far as this person can open them.
export async function chatsBehind(
  chats: Pick<ChatRooms, "of">,
  userId: string,
  rows: { chatRoomId: string | null }[],
) {
  if (rows.every(({ chatRoomId }) => chatRoomId === null)) {
    return new Map<string, Room>();
  }
  return new Map((await chats.of(userId)).map((room) => [room.id, room]));
}
