import {
  canManageMember,
  type AssignableRole,
  type Member,
  type SessionUser,
} from "@devidian/shared";
import type { MembersRepository } from "./members.repository.js";

export type MemberChange = "ok" | "not-found" | "forbidden";

export interface MembersService {
  list: () => Promise<Member[]>;
  changeRole: (actor: SessionUser, id: string, role: AssignableRole) => Promise<MemberChange>;
  remove: (actor: SessionUser, id: string) => Promise<MemberChange>;
}

export function createMembersService(repository: MembersRepository): MembersService {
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
    changeRole: (actor, id, role) =>
      guarded(actor, id, role, () => repository.updateRole(id, role)),
    remove: (actor, id) => guarded(actor, id, undefined, () => repository.remove(id)),
  };
}
