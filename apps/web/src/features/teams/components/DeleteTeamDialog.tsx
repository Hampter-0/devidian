import type { Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { deleteTeam } from "../teams.api.js";

interface DeleteTeamDialogProps {
  team: Team;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteTeamDialog({ team, open, onOpenChange }: DeleteTeamDialogProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await deleteTeam(team.id);
      onOpenChange(false);
      await router.invalidate();
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${team.name}?`}
      description="The people in it stay in the workspace. Projects shared with this team lose access through it. The team's vault is deleted with every note in it."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void confirm()}>
            Delete
          </Button>
        </>
      }
    >
      {failed && <Alert>Could not delete {team.name}. Try again.</Alert>}
    </Dialog>
  );
}
