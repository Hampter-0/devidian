import type { ChatMessage } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { deleteMessage } from "../chat.api.js";

interface DeleteMessageDialogProps {
  message: ChatMessage;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteMessageDialog({ message, onClose, onDeleted }: DeleteMessageDialogProps) {
  const [failed, setFailed] = useState(false);

  async function remove() {
    try {
      await deleteMessage(message.id);
    } catch {
      setFailed(true);
      return;
    }
    onClose();
    onDeleted();
  }

  return (
    <Dialog
      open
      title="Delete this message?"
      description="It is gone for everyone, with its files. You can't undo this."
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()}>
            Delete
          </Button>
        </>
      }
    >
      {failed && <Alert>Could not delete the message. Try again.</Alert>}
    </Dialog>
  );
}
