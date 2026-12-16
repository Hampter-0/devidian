import type { Person } from "@devidian/shared";
import { UserRound } from "lucide-react";
import { Popover } from "radix-ui";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";
import { PEOPLE_POPOVER, PeopleList } from "./PeopleList.js";

interface AssigneePickerProps {
  assignees: Person[];
  people: Person[];
  taskRef: string;
  showName?: boolean;
  className?: string;
  onChange: (assigneeIds: string[]) => void;
}

const SHOWN = 3;

function triggerLabel(taskRef: string, assignees: Person[]) {
  if (assignees.length === 0) {
    return `Assign ${taskRef}`;
  }
  return `Assignees for ${taskRef}: ${assignees.map((person) => person.name).join(", ")}`;
}

function Faces({ assignees }: { assignees: Person[] }) {
  if (assignees.length === 0) {
    return (
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-text-muted/60">
        <UserRound className="size-3.5" />
      </span>
    );
  }
  const extra = assignees.length - SHOWN;
  return (
    <span aria-hidden className="flex shrink-0 -space-x-1.5">
      {assignees.slice(0, SHOWN).map((person) => (
        <Avatar
          key={person.id}
          name={person.name}
          src={person.image}
          size="sm"
          className="ring-2 ring-panel"
        />
      ))}
      {extra > 0 && (
        <span className="flex size-6 items-center justify-center rounded-full bg-border text-[10px] text-text ring-2 ring-panel">
          +{extra}
        </span>
      )}
    </span>
  );
}

function Names({ assignees }: { assignees: Person[] }) {
  if (assignees.length === 0) {
    return <span className="text-text-muted">No assignees</span>;
  }
  return <span className="truncate">{assignees.map((person) => person.name).join(", ")}</span>;
}

function toggled(assignees: Person[], person: Person) {
  const ids = assignees.map((assignee) => assignee.id);
  if (ids.includes(person.id)) {
    return ids.filter((id) => id !== person.id);
  }
  return [...ids, person.id];
}

// Pick as many people as you like; the list stays open while you tick them.
export function AssigneePicker({
  assignees,
  people,
  taskRef,
  showName = false,
  className,
  onChange,
}: AssigneePickerProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={triggerLabel(taskRef, assignees)}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md p-1 text-sm text-text-muted hover:bg-panel-raised hover:text-text",
            showName && "pr-2",
            className,
          )}
        >
          <Faces assignees={assignees} />
          {showName && <Names assignees={assignees} />}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          aria-label={`Assignees for ${taskRef}`}
          className={PEOPLE_POPOVER}
        >
          <PeopleList
            people={people}
            isPicked={(person) => assignees.some((assignee) => assignee.id === person.id)}
            onToggle={(person) => {
              onChange(toggled(assignees, person));
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
