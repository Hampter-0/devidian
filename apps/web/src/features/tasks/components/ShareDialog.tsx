import type { Person, Task } from "@devidian/shared";
import { Link } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useTaskListContext } from "../task-list-context.js";
import { AccessList } from "./AccessList.js";
import { AccessMenu } from "./AccessMenu.js";
import { PeopleField } from "./PeopleField.js";

const PART = "-mx-6 border-t border-border px-6";

function InviteForm({ task }: { task: Task }) {
  const { actions } = useTaskListContext();
  const [picked, setPicked] = useState<Person[]>([]);
  return (
    <section className="space-y-2 py-6">
      <h3 className="text-base font-medium">Invite people</h3>
      <div className="flex items-start gap-2">
        <PeopleField
          label="Add members by name or email"
          placeholder="Add members by name or email"
          picked={picked}
          without={task.collaborators}
          onAdd={(person) => {
            setPicked([...picked, person]);
          }}
          onRemove={({ id }) => {
            setPicked(picked.filter((person) => person.id !== id));
          }}
        />
        <Button
          size="sm"
          className="h-9"
          disabled={picked.length === 0}
          onClick={() => {
            setPicked([]);
            void actions.addCollaborators(task, picked);
          }}
        >
          Invite
        </Button>
      </div>
    </section>
  );
}

// Who can open the task: people you add, its projects, or the whole workspace.
export function ShareDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { urlOf } = useTaskListContext();
  return (
    <Dialog
      open
      title={`Share ${task.title}`}
      titleBar
      className="max-w-140 gap-0 pb-4"
      onOpenChange={onClose}
    >
      <InviteForm task={task} />
      <section className={`${PART} space-y-4 pt-6 pb-4`}>
        <div className="space-y-2">
          <h3 className="text-base font-medium">Access settings</h3>
          <AccessMenu task={task} />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-medium">Who has access?</h3>
          <AccessList task={task} />
        </div>
      </section>
      <div className={`${PART} flex justify-end pt-4`}>
        <Button
          variant="secondary"
          size="sm"
          className="h-9 bg-bg"
          onClick={() => void navigator.clipboard.writeText(urlOf(task))}
        >
          <Link />
          Copy task link
        </Button>
      </div>
    </Dialog>
  );
}
