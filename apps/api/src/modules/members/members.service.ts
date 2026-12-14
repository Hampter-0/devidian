import {
  canManageMember,
  type AddUserInput,
  type AddedUser,
  type AssignableRole,
  type Member,
  type SessionUser,
} from "@devidian/shared";
import type { Auth } from "../auth/auth.js";
import { createUserWithPassword } from "../auth/auth.service.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { MembersRepository } from "./members.repository.js";
import { generateTemporaryPassword } from "./temporary-password.js";

export type MemberChange = "ok" | "not-found" | "forbidden";
export type AddUserResult = AddedUser | "forbidden" | "email-taken";

export interface MembersService {
  list: () => Promise<Member[]>;
  add: (actor: SessionUser, input: AddUserInput) => Promise<AddUserResult>;
  changeRole: (actor: SessionUser, id: string, role: AssignableRole) => Promise<MemberChange>;
  remove: (actor: SessionUser, id: string) => Promise<MemberChange>;
}

export function createMembersService(
  repository: MembersRepository,
  teams: TeamsRepository,
  auth: Auth,
): MembersService {
  async function guarded(
    actor: SessionUser,
    id: string,
    newRole: AssignableRole | undefined,
    change: () => Promise<void>,
  ): Promise<MemberChange> {
    const target = await repository.find(id);
    if (!target) {
      return "not-found";
    }
    if (!canManageMember(actor, target, newRole)) {
      return "forbidden";
    }
    await change();
    return "ok";
  }

  return {
    list: () => repository.list(),
    add: async (actor, input) => {
      if (input.role === "admin" && actor.role !== "owner") {
        return "forbidden";
      }
      if (await repository.findByEmail(input.email)) {
        return "email-taken";
      }
      const temporaryPassword = generateTemporaryPassword();
      const { teamIds, ...account } = input;
      const user = await createUserWithPassword(auth, { ...account, password: temporaryPassword });
      await repository.updateRole(user.id, input.role);
      await repository.setMustChangePassword(user.id, true);
      await teams.addUserToTeams(user.id, await teams.existingIds(teamIds));
      const member = await repository.find(user.id);
      if (!member) {
        throw new Error("Added user was not found");
      }
      return { member, temporaryPassword };
    },
    changeRole: (actor, id, role) =>
      guarded(actor, id, role, () => repository.updateRole(id, role)),
    remove: (actor, id) => guarded(actor, id, undefined, () => repository.remove(id)),
  };
}
