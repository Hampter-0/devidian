import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useSubmit } from "../../../components/ui/use-submit.js";

interface ConfirmDialogProps {
  title: string;
  description: string;
  button: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, description, button, onConfirm, onClose } = props;
  const { pending, failure, submit } = useSubmit(onClose);
  return (
    <Dialog
      open
      title={title}
      description={description}
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void submit(onConfirm)}>
            {button}
          </Button>
        </>
      }
    >
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
