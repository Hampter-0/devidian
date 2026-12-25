import type { SavedView } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";

interface DeleteViewDialogProps {
  view: SavedView;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

function descriptionOf({ shared }: SavedView) {
  if (shared) {
    return "It goes for everyone in the workspace. The tasks stay as they are.";
  }
  return "The tasks stay as they are.";
}

export function DeleteViewDialog({ view, onDelete, onClose }: DeleteViewDialogProps) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await onDelete();
      onClose();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Delete ${view.name}?`}
      description={descriptionOf(view)}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void confirm()}>
            Delete
          </Button>
        </>
      }
    >
      {failed && <Alert>Could not delete {view.name}. Try again.</Alert>}
    </Dialog>
  );
}
