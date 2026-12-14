import type { Auth } from "../auth/auth.js";
import type { MembersRepository } from "../members/members.repository.js";

export type ChoosePasswordResult = "ok" | "not-needed";

export interface AccountService {
  chooseFirstPassword: (userId: string, password: string) => Promise<ChoosePasswordResult>;
}

export function createAccountService(auth: Auth, members: MembersRepository): AccountService {
  return {
    // Replaces the temporary password an admin gave out; a normal password change needs the old one.
    chooseFirstPassword: async (userId, password) => {
      if (!(await members.mustChangePassword(userId))) {
        return "not-needed";
      }
      const context = await auth.$context;
      await context.internalAdapter.updatePassword(userId, await context.password.hash(password));
      await members.setMustChangePassword(userId, false);
      return "ok";
    },
  };
}
