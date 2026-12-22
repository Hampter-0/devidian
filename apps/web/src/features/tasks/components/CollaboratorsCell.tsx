import { taskRef, type Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Popover } from "radix-ui";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { useTaskListContext } from "../task-list-context.js";
import { PEOPLE_POPOVER, PeopleList } from "./PeopleList.js";

const SHOWN = 4;

// Who follows a task along; a click adds or removes people.
export function CollaboratorsCell({ task }: { task: Task }) {
  const { actions, peopleFor } = useTaskListContext();
  const label = `Collaborators for ${taskRef(task.projectKey, task.number)}`;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-full w-full cursor-pointer items-center rounded-md px-2.5 hover:bg-panel-raised"
        >
          <span aria-hidden className="flex items-center -space-x-1.5">
            {task.collaborators.slice(0, SHOWN).map((person) => (
              <Avatar
                key={person.id}
                name={person.name}
                src={person.image}
                size="sm"
                className="ring-2 ring-panel"
              />
            ))}
            {task.collaborators.length === 0 && (
              <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-text-muted/60 text-text-muted opacity-0 group-hover:opacity-100">
                <Plus className="size-3.5" />
              </span>
            )}
          </span>
        </button>
      </Popover.Trigger>
      <PopoverPanel align="start" sideOffset={6} aria-label={label} className={PEOPLE_POPOVER}>
        <PeopleList
          people={peopleFor(task.projectKey)}
          isPicked={(person) => task.collaborators.some(({ id }) => id === person.id)}
          onToggle={(person) => void actions.toggleCollaborator(task, person)}
        />
      </PopoverPanel>
    </Popover.Root>
  );
}
