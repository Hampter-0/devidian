import type { AddedUser, SessionUser, Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { CopyField } from "../../../components/ui/CopyField.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { AddUserForm } from "./AddUserForm.js";

function UserAdded({ added }: { added: AddedUser }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        {added.member.name} can now sign in with {added.member.email} and this temporary password.
        They choose their own password the first time they sign in.
      </p>
      <CopyField label="Temporary password" value={added.temporaryPassword} />
      <p className="text-sm text-text-muted">
        The password is only shown now. Share it in a safe way, not in a public channel.
      </p>
    </div>
  );
}

export function AddUserDialog({ actor, teams }: { actor: SessionUser; teams: Team[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<AddedUser>();

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setAdded(undefined);
    }
  }

  function handleAdded(user: AddedUser) {
    setAdded(user);
    void router.invalidate();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Add user"
      description="Create an account with a temporary password, for people who can't use an invite."
      trigger={
        <Button variant="secondary">
          <UserRoundPlus />
          Add user
        </Button>
      }
    >
      {added && <UserAdded added={added} />}
      {!added && <AddUserForm actor={actor} teams={teams} onAdded={handleAdded} />}
    </Dialog>
  );
}
