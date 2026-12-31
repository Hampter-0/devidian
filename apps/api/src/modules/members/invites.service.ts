import {
  INVITE_TTL_DAYS,
  type AcceptInviteInput,
  type CreateInviteInput,
  type CreatedInvite,
  type Invite,
  type InvitePreview,
  type SessionUser,
} from "@devidian/shared";
import type { Auth } from "../auth/auth.js";
import { createUserWithPassword } from "../auth/auth.service.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import { generateInviteToken, hashInviteToken } from "./invite-token.js";
import { inviteUrl } from "./invite-url.js";
import type { InvitesRepository } from "./invites.repository.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { MembersRepository } from "./members.repository.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export type CreateInviteResult = CreatedInvite | "already-member" | "forbidden";
export type AcceptInviteResult = "ok" | "invalid" | "email-taken";

export interface InviteEmail {
  to: string;
  invitedBy: string;
  url: string;
}

export interface InvitesService {
  listPending: () => Promise<Invite[]>;
  create: (actor: SessionUser, input: CreateInviteInput) => Promise<CreateInviteResult>;
  revoke: (id: string) => Promise<boolean>;
  preview: (token: string) => Promise<InvitePreview | undefined>;
  accept: (token: string, input: AcceptInviteInput) => Promise<AcceptInviteResult>;
}

interface InvitesDependencies {
  invites: InvitesRepository;
  members: MembersRepository;
  teams: TeamsRepository;
  workspace: WorkspaceService;
  auth: Auth;
  appUrl: string;
  sendInvite: (email: InviteEmail) => Promise<void>;
}

// One with an email address is for that person only.
function usesFor(email: string | undefined, maxUses: number) {
  if (email) {
    return 1;
  }
  return maxUses;
}

export function createInvitesService(deps: InvitesDependencies): InvitesService {
  const { invites, members } = deps;

  async function createAccount(inviteId: string, email: string, input: AcceptInviteInput) {
    if (!(await invites.claim(inviteId))) {
      return "invalid";
    }
    try {
      const user = await createUserWithPassword(deps.auth, { ...input, email });
      return user.id;
    } catch (error) {
      await invites.release(inviteId);
      throw error;
    }
  }

  return {
    listPending: () => invites.listPending(),

    create: async (actor, { email, role, teamIds, maxUses }) => {
      if (role === "admin" && actor.role !== "owner") {
        return "forbidden";
      }
      if (email && (await members.findByEmail(email))) {
        return "already-member";
      }
      if (email) {
        await invites.removePendingFor(email);
      }
      const token = generateInviteToken();
      const invite = await invites.create({
        email: email ?? null,
        role,
        tokenHash: hashInviteToken(token),
        invitedById: actor.id,
        maxUses: usesFor(email, maxUses),
        expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * DAY_MS),
        teamIds: await deps.teams.existingIds(teamIds),
      });
      const url = inviteUrl(deps.appUrl, token);
      if (email) {
        await deps.sendInvite({ to: email, invitedBy: actor.name, url });
      }
      return { invite, url, emailSent: Boolean(email) };
    },

    revoke: (id) => invites.remove(id),

    preview: async (token) => {
      const invite = await invites.findPending(hashInviteToken(token));
      if (!invite) {
        return undefined;
      }
      const { name } = await deps.workspace.get();
      const { email, role, selfRegistered } = invite;
      return { workspaceName: name, email, role, selfRegistered };
    },

    accept: async (token, input) => {
      const invite = await invites.findPending(hashInviteToken(token));
      if (!invite) {
        return "invalid";
      }
      // An email invite is for that address only, whatever the form says.
      const email = invite.email ?? input.email;
      if (await members.findByEmail(email)) {
        return "email-taken";
      }
      const userId = await createAccount(invite.id, email, input);
      if (userId === "invalid") {
        return "invalid";
      }
      await members.updateRole(userId, invite.role);
      await deps.teams.addUserToTeams(userId, invite.teamIds);
      await invites.removePendingFor(email);
      return "ok";
    },
  };
}
