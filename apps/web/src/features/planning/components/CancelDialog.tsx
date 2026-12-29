import type { Meeting } from "@devidian/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useSubmit } from "../../../components/ui/use-submit.js";

interface CancelDialogProps {
  meeting: Meeting;
  onCancel: () => Promise<void>;
  onClose: () => void;
}

export function CancelDialog({ meeting, onCancel, onClose }: CancelDialogProps) {
  const { pending, failure, submit } = useSubmit(onClose);
  let what = "This meeting is called off";
  if (meeting.repeat) {
    what = "Every time it was still to come is called off";
  }
  return (
    <Dialog
      open
      title={`Call off ${meeting.title}?`}
      description={`${what}, and everyone who was invited hears about it. This can't be undone.`}
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void submit(onCancel)}>
            Call off
          </Button>
        </>
      }
    >
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
