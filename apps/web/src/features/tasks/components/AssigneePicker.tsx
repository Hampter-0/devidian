import type { Person } from "@devidian/shared";
import { UserRound, UserX } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";

interface AssigneePickerProps {
  assignee: Person | null;
  people: Person[];
  taskRef: string;
  showName?: boolean;
  className?: string;
  onChange: (assigneeId: string | null) => void;
}

function triggerLabel(taskRef: string, assignee: Person | null) {
  if (!assignee) {
    return `Assign ${taskRef}`;
  }
  return `${taskRef} is assigned to ${assignee.name}`;
}

function menuItems(
  people: Person[],
  assignee: Person | null,
  onChange: (id: string | null) => void,
) {
  const items: DropdownMenuItem[] = people.map((person) => ({
    label: person.name,
    icon: (
      <span aria-hidden>
        <Avatar name={person.name} src={person.image} size="sm" className="size-5 text-[9px]" />
      </span>
    ),
    onSelect: () => {
      onChange(person.id);
    },
  }));
  if (!assignee) {
    return items;
  }
  const unassign = {
    label: "Unassign",
    icon: <UserX />,
    onSelect: () => {
      onChange(null);
    },
  };
  return [unassign, ...items];
}

function Face({ assignee }: { assignee: Person | null }) {
  if (!assignee) {
    return (
      <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-text-muted/60">
        <UserRound className="size-3.5" />
      </span>
    );
  }
  return <Avatar name={assignee.name} src={assignee.image} size="sm" />;
}

function Name({ assignee }: { assignee: Person | null }) {
  if (!assignee) {
    return <span className="text-text-muted">No assignee</span>;
  }
  return <span className="truncate">{assignee.name}</span>;
}

// One person is responsible for a task, like Asana's assignee.
export function AssigneePicker({
  assignee,
  people,
  taskRef,
  showName = false,
  className,
  onChange,
}: AssigneePickerProps) {
  return (
    <DropdownMenu
      trigger={
        <button
          type="button"
          aria-label={triggerLabel(taskRef, assignee)}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md p-1 text-sm text-text-muted hover:bg-panel-raised hover:text-text",
            showName && "pr-2",
            className,
          )}
        >
          <Face assignee={assignee} />
          {showName && <Name assignee={assignee} />}
        </button>
      }
      items={menuItems(people, assignee, onChange)}
    />
  );
}
