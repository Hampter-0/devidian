import type { Team } from "@devidian/shared";
import type { TeamsRepository } from "./teams.repository.js";

export type TeamResult = Team | "not-found" | "name-taken";

export interface TeamsService {
  list: () => Promise<Team[]>;
  create: (name: string) => Promise<TeamResult>;
  rename: (id: string, name: string) => Promise<TeamResult>;
  remove: (id: string) => Promise<boolean>;
  setMembers: (id: string, userIds: string[]) => Promise<TeamResult>;
}

export function createTeamsService(repository: TeamsRepository): TeamsService {
  async function nameTakenByOther(name: string, id?: string) {
    const existing = await repository.findIdByName(name);
    return existing !== undefined && existing !== id;
  }

  async function found(id: string): Promise<TeamResult> {
    return (await repository.find(id)) ?? "not-found";
  }

  return {
    list: () => repository.list(),
    create: async (name) => {
      if (await nameTakenByOther(name)) {
        return "name-taken";
      }
      return found(await repository.create(name));
    },
    rename: async (id, name) => {
      if (!(await repository.find(id))) {
        return "not-found";
      }
      if (await nameTakenByOther(name, id)) {
        return "name-taken";
      }
      await repository.rename(id, name);
      return found(id);
    },
    remove: (id) => repository.remove(id),
    setMembers: async (id, userIds) => {
      if (!(await repository.find(id))) {
        return "not-found";
      }
      await repository.setMembers(id, userIds);
      return found(id);
    },
  };
}
