import type { Sprint } from "@devidian/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useDialogAction } from "./use-dialog-action.js";
import type { SprintActions } from "./use-sprints.js";

interface DeleteSprintDialogProps {
  sprint: Sprint;
  sprints: SprintActions;
  onClose: () => void;
}

export function DeleteSprintDialog({ sprint, sprints, onClose }: DeleteSprintDialogProps) {
  const { pending, failure, run } = useDialogAction(onClose);
  return (
    <Dialog
      open
      title={`Delete ${sprint.name}?`}
      description="Its tasks stay in the project, and the open ones go back to the backlog."
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => void run(() => sprints.remove(sprint))}
          >
            Delete
          </Button>
        </>
      }
    >
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
