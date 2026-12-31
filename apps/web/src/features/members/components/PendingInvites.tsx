import type { Invite, Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Link2, Mail, X } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { revokeInvite } from "../members.api.js";
import { ROLE_LABELS } from "../role-labels.js";

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

interface InviteRowProps {
  invite: Invite;
  teams: Team[];
  onError: () => void;
}

function inviteDetails(invite: Invite, teams: Team[]) {
  const teamNames = teams.filter((team) => invite.teamIds.includes(team.id)).map((t) => t.name);
  const parts = [ROLE_LABELS[invite.role]];
  if (teamNames.length > 0) {
    parts.push(teamNames.join(", "));
  }
  if (invite.maxUses > 1) {
    parts.push(`${String(invite.uses)} of ${String(invite.maxUses)} joined`);
  }
  parts.push(`expires ${dateFormat.format(invite.expiresAt)}`);
  if (invite.selfRegistered) {
    parts.push("registered themselves");
  }
  if (invite.invitedBy) {
    parts.push(`invited by ${invite.invitedBy}`);
  }
  return parts.join(" - ");
}

function InviteRow({ invite, teams, onError }: InviteRowProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  let icon = <Mail />;
  let title = invite.email ?? "";
  if (!invite.email) {
    icon = <Link2 />;
    title = "Invite link";
  }

  async function revoke() {
    setPending(true);
    try {
      await revokeInvite(invite.id);
      await router.invalidate();
    } catch {
      onError();
      setPending(false);
    }
  }

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-panel-raised text-text-muted [&_svg]:size-4">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-sm text-text-muted">{inviteDetails(invite, teams)}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Revoke invite for ${title}`}
        disabled={pending}
        onClick={() => void revoke()}
      >
        <X />
      </Button>
    </li>
  );
}

export function PendingInvites({ invites, teams }: { invites: Invite[]; teams: Team[] }) {
  const [failed, setFailed] = useState(false);

  if (invites.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="font-medium">Pending invites</h2>
      <Card className="p-0">
        {failed && (
          <div className="p-4">
            <Alert>Could not revoke the invite. Try again.</Alert>
          </div>
        )}
        <ul aria-label="Pending invites" className="divide-y divide-border">
          {invites.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              teams={teams}
              onError={() => {
                setFailed(true);
              }}
            />
          ))}
        </ul>
      </Card>
    </section>
  );
}
