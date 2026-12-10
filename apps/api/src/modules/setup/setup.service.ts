import type { SetupInput, SetupStatus } from "@devidian/shared";
import { hashPassword } from "better-auth/crypto";
import { setupCodesMatch } from "./setup-code.js";
import type { SetupRepository } from "./setup.repository.js";

export type SetupResult = "ok" | "invalid-code" | "already-complete";

export interface SetupService {
  code: string;
  status: () => Promise<SetupStatus>;
  verifyCode: (code: string) => Promise<SetupResult>;
  complete: (input: SetupInput) => Promise<SetupResult>;
}

export function createSetupService(repository: SetupRepository, code: string): SetupService {
  async function check(given: string): Promise<SetupResult | undefined> {
    if (await repository.isComplete()) {
      return "already-complete";
    }
    if (!setupCodesMatch(code, given)) {
      return "invalid-code";
    }
    return undefined;
  }

  return {
    code,
    status: async () => ({ required: !(await repository.isComplete()) }),
    verifyCode: async (given) => (await check(given)) ?? "ok",
    complete: async (input) => {
      const failure = await check(input.code);
      if (failure) {
        return failure;
      }

      const created = await repository.complete({
        workspaceName: input.workspaceName,
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
      });
      if (!created) {
        return "already-complete";
      }
      return "ok";
    },
  };
}
