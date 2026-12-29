import type { Role } from "@devidian/shared";
import { hashInviteToken } from "./invite-token.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { RegistrationService } from "../registration/registration.service.js";
import type { InvitesRepository } from "./invites.repository.js";

export type InviteSignUpError = "invite_required" | "invite_email_mismatch";

interface NewGithubUser {
  email: string;
  emailVerified: boolean;
}

export interface InviteSignUp {
  check: (token: string | undefined, email: string) => Promise<InviteSignUpError | undefined>;
  claim: (token: string | undefined, user: NewGithubUser) => Promise<Role | undefined>;
  joinTeams: (token: string | undefined, userId: string) => Promise<void>;
}

// Lets someone without an account sign up through GitHub, with a valid invite or when
// registration is open.
export function createInviteSignUp(
  invites: InvitesRepository,
  teams: TeamsRepository,
  registration: Pick<RegistrationService, "admits">,
): InviteSignUp {
  async function findFor(token: string | undefined, email: string) {
    if (!token) {
      return "invite_required";
    }
    const invite = await invites.findPending(hashInviteToken(token));
    if (!invite) {
      return "invite_required";
    }
    if (invite.email && invite.email !== email.toLowerCase()) {
      return "invite_email_mismatch";
    }
    return invite;
  }

  return {
    check: async (token, email) => {
      const result = await findFor(token, email);
      if (typeof result === "string") {
        return result;
      }
      return undefined;
    },
    claim: async (token, { email, emailVerified }) => {
      const invite = await findFor(token, email);
      if (typeof invite !== "string" && (await invites.claim(invite.id))) {
        return invite.role;
      }
      if (emailVerified && (await registration.admits(email))) {
        return "member";
      }
      return undefined;
    },
    joinTeams: async (token, userId) => {
      if (!token) {
        return;
      }
      await teams.addUserToTeams(userId, await invites.teamIdsFor(hashInviteToken(token)));
    },
  };
}
