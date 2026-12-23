import type { Sprint } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import type { Totals } from "./sprint-groups.js";
import { useDialogAction } from "./use-dialog-action.js";
import type { SprintActions } from "./use-sprints.js";

const BACKLOG = "backlog";

interface CompleteSprintDialogProps {
  sprint: Sprint;
  totals: Totals;
  sprints: SprintActions;
  onClose: () => void;
}

function summary({ tasks, done }: Totals) {
  if (tasks === 0) {
    return "It has no tasks.";
  }
  if (tasks === done) {
    return "Every task is done.";
  }
  return `${String(done)} of ${String(tasks)} tasks are done.`;
}

// Asks where the open tasks go.
export function CompleteSprintDialog(props: CompleteSprintDialogProps) {
  const { sprint, totals, sprints, onClose } = props;
  const planned = sprints.list.filter(({ state }) => state === "planned");
  const [target, setTarget] = useState(planned[0]?.id ?? BACKLOG);
  const { pending, failure, run } = useDialogAction(onClose);

  function moveTo() {
    if (target === BACKLOG) {
      return null;
    }
    return target;
  }

  return (
    <Dialog
      open
      title={`Complete ${sprint.name}?`}
      description={summary(totals)}
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={() => void run(() => sprints.complete(sprint, moveTo()))}
          >
            Complete sprint
          </Button>
        </>
      }
    >
      {totals.done < totals.tasks && (
        <Select
          label="Move the open tasks to"
          value={target}
          options={[
            ...planned.map(({ id, name }) => ({ value: id, label: name })),
            { value: BACKLOG, label: "Backlog" },
          ]}
          onChange={(event) => {
            setTarget(event.target.value);
          }}
        />
      )}
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
