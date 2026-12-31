import { INVITE_TTL_DAYS, type CreatedInvite, type SessionUser, type Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { CopyField } from "../../../components/ui/CopyField.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { InviteForm } from "./InviteForm.js";

function InviteCreated({ created }: { created: CreatedInvite }) {
  const { maxUses } = created.invite;
  let message = "Share this link with the person you want to invite.";
  if (created.invite.email) {
    message = `We emailed an invite to ${created.invite.email}. You can also share this link with them.`;
  }
  let uses = "once";
  if (maxUses > 1) {
    message = "Share this link with the people you want to invite.";
    uses = `for ${String(maxUses)} people`;
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">{message}</p>
      <CopyField label="Invite link" value={created.url} />
      <p className="text-sm text-text-muted">
        The link works {uses} and expires in {INVITE_TTL_DAYS} days. It is only shown now.
      </p>
    </div>
  );
}

export function InviteDialog({ actor, teams }: { actor: SessionUser; teams: Team[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<CreatedInvite>();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setCreated(undefined);
    }
  }

  function handleCreated(invite: CreatedInvite) {
    setCreated(invite);
    void router.invalidate();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Invite people"
      description="Invites expire after 7 days."
      trigger={
        <Button>
          <UserPlus />
          Invite
        </Button>
      }
    >
      {created && <InviteCreated created={created} />}
      {!created && <InviteForm actor={actor} teams={teams} onCreated={handleCreated} />}
    </Dialog>
  );
}
