import type { Person, Task } from "@devidian/shared";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { PEOPLE_POPOVER, PeopleList } from "./PeopleList.js";

interface BulkAssignButtonProps {
  tasks: Task[];
  people: Person[];
  trigger: ReactNode;
  onChange: (task: Task, assigneeIds: string[]) => void;
}

function hasPerson(task: Task, person: Person) {
  return task.assignees.some((assignee) => assignee.id === person.id);
}

// Ticked when everyone picked has the person; ticking adds them to all, unticking takes them off all.
export function BulkAssignButton({ tasks, people, trigger, onChange }: BulkAssignButtonProps) {
  const onAll = (person: Person) => tasks.every((task) => hasPerson(task, person));

  function toggle(person: Person) {
    const remove = onAll(person);
    for (const task of tasks) {
      const ids = task.assignees.map((assignee) => assignee.id).filter((id) => id !== person.id);
      if (!remove) {
        ids.push(person.id);
      }
      onChange(task, ids);
    }
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <PopoverPanel
        side="top"
        sideOffset={10}
        aria-label="Assignees for the selected tasks"
        className={PEOPLE_POPOVER}
      >
        <PeopleList people={people} isPicked={onAll} onToggle={toggle} />
      </PopoverPanel>
    </Popover.Root>
  );
}
