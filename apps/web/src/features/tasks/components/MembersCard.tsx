import type { Task } from "@devidian/shared";
import { Bell, Copy, Plus } from "lucide-react";
import { Popover } from "radix-ui";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import { usePeople } from "../use-people.js";
import { PeopleField } from "./PeopleField.js";

const SHOWN = 3;

function JoinButton({ task }: { task: Task }) {
  const { actions, userId } = useTaskListContext();
  const me = usePeople().find(({ id }) => id === userId);
  const joined = task.collaborators.some(({ id }) => id === userId);
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={!me}
      onClick={() => {
        if (me) {
          void actions.toggleCollaborator(task, me);
        }
      }}
    >
      <Bell className="size-3.5 fill-current" />
      {joined && "Leave task"}
      {!joined && "Join task"}
    </Button>
  );
}

function copyNames(task: Task) {
  const names = task.collaborators.map(({ name }) => name).join(", ");
  void navigator.clipboard.writeText(names);
}

// The faces in the panel's header; a click shows who is on the task, to add and remove people.
export function MembersCard({ task }: { task: Task }) {
  const { actions } = useTaskListContext();
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Task members"
        title="Task members"
        className="mr-1 hidden cursor-pointer items-center -space-x-1.5 rounded-full sm:flex"
      >
        {task.collaborators.slice(0, SHOWN).map((person) => (
          <Avatar
            key={person.id}
            name={person.name}
            src={person.image}
            size="sm"
            className="ring-2 ring-panel"
          />
        ))}
        <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-text-muted/60 bg-panel text-text-muted hover:text-text">
          <Plus className="size-3.5" />
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label="Task members"
          sideOffset={6}
          collisionPadding={8}
          className="z-40 w-100 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-panel px-4 pt-3 pb-4 shadow-xl shadow-black/40"
        >
          <div className="mb-1 flex h-9 items-center justify-between">
            <h3 className="text-base font-medium">Members</h3>
            <JoinButton task={task} />
          </div>
          <PeopleField
            label="Add members"
            picked={task.collaborators}
            onAdd={(person) => void actions.toggleCollaborator(task, person)}
            onRemove={(person) => void actions.toggleCollaborator(task, person)}
            after={
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Copy the list of members"
                title="Copy the list of members"
                onClick={() => {
                  copyNames(task);
                }}
              >
                <Copy />
              </Button>
            }
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
