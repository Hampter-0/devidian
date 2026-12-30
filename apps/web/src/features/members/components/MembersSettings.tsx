import type {
  Invite,
  Member,
  Registration,
  SessionUser,
  Team,
  TwoFactorPolicy,
} from "@devidian/shared";
import { isAdmin } from "../../auth/roles.js";
import { AddUserDialog } from "./AddUserDialog.js";
import { InviteDialog } from "./InviteDialog.js";
import { MembersList } from "./MembersList.js";
import { PendingInvites } from "./PendingInvites.js";
import { RegistrationSettings } from "./RegistrationSettings.js";
import { TwoFactorPolicySettings } from "./TwoFactorPolicySettings.js";

interface MembersSettingsProps {
  actor: SessionUser;
  members: Member[];
  invites: Invite[];
  teams: Team[];
  // Only admins get to see these.
  registration?: Registration;
  twoFactorPolicy?: TwoFactorPolicy;
}

export function MembersSettings(props: MembersSettingsProps) {
  const { actor, members, invites, teams, registration, twoFactorPolicy } = props;
  return (
    <div className="mx-6 max-w-2xl space-y-8 md:mx-10">
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div className="min-w-60 flex-1">
            <h2 className="font-medium">Members</h2>
            <p className="text-sm text-text-muted">Everyone who can sign in to this workspace.</p>
          </div>
          {isAdmin(actor) && (
            <div className="flex gap-2">
              <AddUserDialog actor={actor} teams={teams} />
              <InviteDialog actor={actor} teams={teams} />
            </div>
          )}
        </div>
        <MembersList actor={actor} members={members} />
      </section>
      <PendingInvites invites={invites} teams={teams} />
      {registration && <RegistrationSettings registration={registration} />}
      {twoFactorPolicy && <TwoFactorPolicySettings policy={twoFactorPolicy} />}
    </div>
  );
}
