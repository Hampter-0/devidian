import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { passkeyName, removePasskey, type Passkey } from "../passkeys.api.js";

interface RemovePasskeyDialogProps {
  passkey: Passkey;
  onClose: () => void;
}

export function RemovePasskeyDialog({ passkey, onClose }: RemovePasskeyDialogProps) {
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Remove ${passkeyName(passkey)}?`}
      description="You can't sign in with it anymore. Remove it from your device or password manager too."
    >
      {failure && <Alert>{failure}</Alert>}
      <Button
        variant="danger"
        disabled={pending}
        onClick={() =>
          void submit(async () => {
            await removePasskey(passkey.id);
            await router.invalidate();
          })
        }
      >
        Remove
      </Button>
    </Dialog>
  );
}
