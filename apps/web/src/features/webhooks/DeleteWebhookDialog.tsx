import type { Webhook } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { deleteWebhook } from "./webhooks.api.js";

export function DeleteWebhookDialog({
  webhook,
  onClose,
}: {
  webhook: Webhook;
  onClose: () => void;
}) {
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);

  async function confirm() {
    await submit(async () => {
      await deleteWebhook(webhook.id);
      await router.invalidate();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Delete ${webhook.name}?`}
      description={`Nothing is sent to ${webhook.host} anymore, and the log goes too.`}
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
