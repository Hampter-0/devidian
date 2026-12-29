import type { ApiToken } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { deleteApiToken } from "./api-tokens.api.js";

interface DeleteApiTokenDialogProps {
  token: ApiToken;
  onClose: () => void;
}

export function DeleteApiTokenDialog({ token, onClose }: DeleteApiTokenDialogProps) {
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);

  async function confirm() {
    await submit(async () => {
      await deleteApiToken(token.id);
      await router.invalidate();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Delete ${token.name}?`}
      description="Whatever uses this token can't reach your work anymore. What it made stays."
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
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
