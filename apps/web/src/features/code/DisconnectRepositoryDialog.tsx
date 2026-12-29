import type { Repository } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { disconnectRepository } from "./repositories.api.js";

interface DisconnectRepositoryDialogProps {
  projectKey: string;
  repository: Repository;
  onClose: () => void;
}

export function DisconnectRepositoryDialog(props: DisconnectRepositoryDialogProps) {
  const { projectKey, repository, onClose } = props;
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);

  async function confirm() {
    await submit(async () => {
      await disconnectRepository(projectKey, repository.id);
      await router.invalidate();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Disconnect ${repository.path}?`}
      description="Its branches and pull requests leave this project and its tasks. Nothing changes in the repository itself."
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
