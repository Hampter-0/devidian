import type { UpdateProfileInput } from "@devidian/shared";
import type { Auth } from "../auth/auth.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { AccountRepository } from "./account.repository.js";
import type { AvatarResult, Avatars } from "./avatar.js";

export type ChoosePasswordResult = "ok" | "not-needed";

export interface AccountService {
  chooseFirstPassword: (userId: string, password: string) => Promise<ChoosePasswordResult>;
  updateProfile: (userId: string, profile: UpdateProfileInput) => Promise<void>;
  setAvatar: (userId: string, file: Buffer) => Promise<AvatarResult>;
  removeAvatar: (userId: string) => Promise<void>;
}

interface AccountDeps {
  auth: Auth;
  members: MembersRepository;
  repository: AccountRepository;
  avatars: Avatars;
}

export function createAccountService({
  auth,
  members,
  repository,
  avatars,
}: AccountDeps): AccountService {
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
    updateProfile: (userId, profile) => repository.updateProfile(userId, profile),
    setAvatar: (userId, file) => avatars.set(userId, file),
    removeAvatar: (userId) => avatars.remove(userId),
  };
}
