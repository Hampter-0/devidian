import {
  admitsEmail,
  INVITE_TTL_DAYS,
  type Registration,
  type UpdateRegistrationInput,
} from "@devidian/shared";
import { generateInviteToken, hashInviteToken } from "../members/invite-token.js";
import { inviteUrl } from "../members/invite-url.js";
import type { InvitesRepository } from "../members/invites.repository.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { EmailLimit } from "./email-limit.js";
import type { RegistrationRepository } from "./registration.repository.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const CLOSED: Registration = { open: false, domains: [] };

export type RegisterResult = "ok" | "closed" | "wrong-domain" | "too-many";

export interface RegistrationService {
  get: () => Promise<Registration>;
  update: (input: UpdateRegistrationInput) => Promise<Registration>;
  // Whether someone with this confirmed address can join without an invite.
  admits: (email: string) => Promise<boolean>;
  register: (email: string) => Promise<RegisterResult>;
}

interface RegistrationParts {
  registration: RegistrationRepository;
  invites: Pick<InvitesRepository, "create" | "removeSelfRegistered">;
  members: Pick<MembersRepository, "findByEmail">;
  limit: EmailLimit;
  appUrl: string;
  sendConfirm: (to: string, url: string) => Promise<void>;
  sendAlreadyRegistered: (to: string, url: string) => Promise<void>;
}

export function createRegistrationService(parts: RegistrationParts): RegistrationService {
  const { registration, invites, members, limit, appUrl } = parts;
  const get = async () => (await registration.find()) ?? CLOSED;

  // The link is an invite for that address only, so using it shows the address is theirs.
  async function sendLink(email: string) {
    const token = generateInviteToken();
    await invites.removeSelfRegistered(email);
    await invites.create({
      email,
      role: "member",
      tokenHash: hashInviteToken(token),
      invitedById: null,
      selfRegistered: true,
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * DAY_MS),
      teamIds: [],
    });
    await parts.sendConfirm(email, inviteUrl(appUrl, token));
  }

  return {
    get,
    update: async (input) => {
      await registration.update(input);
      // Links that were sent before may be for addresses that aren't welcome anymore.
      await invites.removeSelfRegistered();
      return get();
    },
    admits: async (email) => admitsEmail(await get(), email),
    register: async (email) => {
      const current = await get();
      if (!current.open) {
        return "closed";
      }
      if (!admitsEmail(current, email)) {
        return "wrong-domain";
      }
      const allowed = limit(email);
      if (allowed === "total") {
        return "too-many";
      }
      // Same answer as always, so it doesn't show what others did with this address.
      if (allowed === "address") {
        return "ok";
      }
      if (await members.findByEmail(email)) {
        await parts.sendAlreadyRegistered(email, `${appUrl}/login`);
        return "ok";
      }
      await sendLink(email);
      return "ok";
    },
  };
}
