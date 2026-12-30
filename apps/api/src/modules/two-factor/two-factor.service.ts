import type { SessionUser, TwoFactorPolicy, TwoFactorStatus } from "@devidian/shared";
import type { TwoFactorRepository } from "./two-factor.repository.js";

export interface TwoFactorService {
  status: (userId: string) => Promise<TwoFactorStatus>;
  policy: () => Promise<TwoFactorPolicy>;
  // "set-up-first": the admin would lock themself out of the page they are on.
  setRequired: (actor: SessionUser, required: boolean) => Promise<"ok" | "set-up-first">;
}

export function createTwoFactorService(
  repository: TwoFactorRepository,
  emailCodes: boolean,
): TwoFactorService {
  return {
    status: async (userId) => {
      const [authenticator, required] = await Promise.all([
        repository.hasAuthenticator(userId),
        repository.isRequiredOf(userId),
      ]);
      return { authenticator, emailCodes, required };
    },
    policy: async () => {
      const [required, missing] = await Promise.all([
        repository.isRequired(),
        repository.namesWithout(),
      ]);
      return { required, missing };
    },
    setRequired: async (actor, required) => {
      if (required && !actor.twoFactorEnabled && (await repository.hasPassword(actor.id))) {
        return "set-up-first";
      }
      await repository.setRequired(required);
      return "ok";
    },
  };
}
