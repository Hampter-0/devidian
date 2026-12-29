import type { GithubApp } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { removeGithubApp } from "./repositories.api.js";

interface DisconnectGithubDialogProps {
  app: GithubApp;
  onClose: () => void;
}

export function DisconnectGithubDialog({ app, onClose }: DisconnectGithubDialogProps) {
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);

  async function confirm() {
    await submit(async () => {
      await removeGithubApp();
      await router.invalidate();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Disconnect GitHub?"
      description={`Every project loses its repositories on GitHub, with their settings here. The app ${app.name} stays on GitHub until you delete it there.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => void confirm()}>
            Disconnect
          </Button>
        </>
      }
    >
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
