import type { Invite, Member, SessionUser } from "@devidian/shared";
import { isAdmin } from "../../auth/roles.js";
import { AddUserDialog } from "./AddUserDialog.js";
import { InviteDialog } from "./InviteDialog.js";
import { MembersList } from "./MembersList.js";
import { PendingInvites } from "./PendingInvites.js";

interface MembersSettingsProps {
  actor: SessionUser;
  members: Member[];
  invites: Invite[];
}

export function MembersSettings({ actor, members, invites }: MembersSettingsProps) {
  return (
    <div className="mx-6 max-w-2xl space-y-8 md:mx-10">
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-medium">Members</h2>
            <p className="text-sm text-text-muted">Everyone who can sign in to this workspace.</p>
          </div>
          {isAdmin(actor) && (
            <div className="flex gap-2">
              <AddUserDialog actor={actor} />
              <InviteDialog actor={actor} />
            </div>
          )}
        </div>
        <MembersList actor={actor} members={members} />
      </section>
      <PendingInvites invites={invites} />
    </div>
  );
}
