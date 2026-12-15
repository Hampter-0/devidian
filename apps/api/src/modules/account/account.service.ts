import type { ChangeEmailInput, UpdateProfileInput } from "@devidian/shared";
import { isAPIError } from "better-auth/api";
import type { Auth, AuthEmails } from "../auth/auth.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { AccountRepository } from "./account.repository.js";
import type { AvatarResult, Avatars } from "./avatar.js";
import { changeEmail, type ChangeEmailResult } from "./change-email.js";

export type ChoosePasswordResult = "ok" | "not-needed";
// "sign-in-again": Better Auth only allows this shortly after signing in.
export type SetPasswordResult = "ok" | "already-set" | "sign-in-again";

export interface AccountService {
  chooseFirstPassword: (userId: string, password: string) => Promise<ChoosePasswordResult>;
  updateProfile: (userId: string, profile: UpdateProfileInput) => Promise<void>;
  setAvatar: (userId: string, file: Buffer) => Promise<AvatarResult>;
  removeAvatar: (userId: string) => Promise<void>;
  setPassword: (headers: Headers, password: string) => Promise<SetPasswordResult>;
  changeEmail: (headers: Headers, input: ChangeEmailInput) => Promise<ChangeEmailResult>;
  hasAuthenticator: (userId: string) => Promise<boolean>;
}

interface AccountDeps {
  auth: Auth;
  members: MembersRepository;
  repository: AccountRepository;
  avatars: Avatars;
  emails: Pick<AuthEmails, "sendPasswordChanged" | "sendEmailChangeRequested">;
}

function setPasswordFailure(error: unknown): SetPasswordResult {
  if (isAPIError(error) && error.body?.code === "PASSWORD_ALREADY_SET") {
    return "already-set";
  }
  if (isAPIError(error) && error.body?.code === "SESSION_NOT_FRESH") {
    return "sign-in-again";
  }
  throw error;
}

export function createAccountService({
  auth,
  members,
  repository,
  avatars,
  emails,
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
    hasAuthenticator: (userId) => repository.hasAuthenticator(userId),
    changeEmail: (headers, input) => changeEmail(auth, emails, headers, input),
    // For people who only sign in with GitHub so far.
    setPassword: async (headers, password) => {
      try {
        await auth.api.setPassword({ headers, body: { newPassword: password } });
      } catch (error) {
        return setPasswordFailure(error);
      }
      const session = await auth.api.getSession({ headers });
      if (session) {
        await emails.sendPasswordChanged(session.user);
      }
      return "ok";
    },
  };
}
