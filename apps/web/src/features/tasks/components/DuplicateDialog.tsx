import { TASK_TITLE_MAX, type DuplicatePart, type Task } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Input } from "../../../components/ui/Input.js";
import { useTaskListContext } from "../task-list-context.js";

const PARTS: [DuplicatePart, string][] = [
  ["description", "Description"],
  ["assignees", "Assignees"],
  ["subtasks", "Subtasks"],
  ["attachments", "Attachments"],
  ["labels", "Labels"],
  ["collaborators", "Collaborators"],
  ["projects", "Projects"],
  ["dates", "Dates"],
  ["dependencies", "Dependencies"],
];

const OFF_AT_FIRST: DuplicatePart[] = ["collaborators", "dates"];

function partsFor(task: Task) {
  if (!task.parentId) {
    return PARTS;
  }
  return [...PARTS.filter(([part]) => part !== "projects"), ["parent", "Parent task"]] as [
    DuplicatePart,
    string,
  ][];
}

// Asks for the copy's name and what it takes along.
export function DuplicateDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { actions } = useTaskListContext();
  const [title, setTitle] = useState(`Duplicate of ${task.title}`.slice(0, TASK_TITLE_MAX));
  const parts = partsFor(task);
  const [include, setInclude] = useState(() =>
    parts.map(([part]) => part).filter((part) => !OFF_AT_FIRST.includes(part)),
  );

  function toggle(part: DuplicatePart) {
    if (include.includes(part)) {
      setInclude(include.filter((item) => item !== part));
      return;
    }
    setInclude([...include, part]);
  }

  return (
    <Dialog
      open
      title="Duplicate task"
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="duplicate-task" disabled={!title.trim()}>
          Create new task
        </Button>
      }
    >
      <form
        id="duplicate-task"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onClose();
          void actions.duplicate(task, { title, include });
        }}
      >
        <Input
          aria-label="New task name"
          maxLength={TASK_TITLE_MAX}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
        />
        <fieldset className="grid gap-2.5 sm:grid-cols-2">
          <legend className="mb-2 text-sm text-text-muted">What to copy</legend>
          {parts.map(([part, label]) => (
            <Checkbox
              key={part}
              label={label}
              checked={include.includes(part)}
              onChange={() => {
                toggle(part);
              }}
            />
          ))}
        </fieldset>
      </form>
    </Dialog>
  );
}
