import type { Member } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { removeMember } from "../members.api.js";

interface RemoveMemberDialogProps {
  member: Member;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveMemberDialog({ member, open, onOpenChange }: RemoveMemberDialogProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await removeMember(member.id);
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
      title={`Remove ${member.name}?`}
      description="They are signed out right away and can't sign in again. You can invite them back later."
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
            Remove
          </Button>
        </>
      }
    >
      {failed && <Alert>Could not remove {member.name}. Try again.</Alert>}
    </Dialog>
  );
}
