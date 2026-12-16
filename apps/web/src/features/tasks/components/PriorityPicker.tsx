import { TASK_PRIORITIES, type TaskPriority } from "@devidian/shared";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { PRIORITY_LABELS } from "../priority-labels.js";
import { PriorityIcon } from "./PriorityIcon.js";

interface PriorityPickerProps {
  priority: TaskPriority;
  taskRef: string;
  showName?: boolean;
  className?: string;
  onChange: (priority: TaskPriority) => void;
}

// Highest first, the way people scan for what matters.
const ORDER = [...TASK_PRIORITIES].reverse();

function PriorityName({ priority }: { priority: TaskPriority }) {
  if (priority === "none") {
    return <span className="text-text-muted">{PRIORITY_LABELS.none}</span>;
  }
  return <span>{PRIORITY_LABELS[priority]}</span>;
}

export function PriorityPicker(props: PriorityPickerProps) {
  const { priority, taskRef, showName = false, className, onChange } = props;
  return (
    <DropdownMenu
      items={ORDER.map((option) => ({
        label: PRIORITY_LABELS[option],
        icon: <PriorityIcon priority={option} />,
        checked: option === priority,
        onSelect: () => {
          onChange(option);
        },
      }))}
      trigger={
        <button
          type="button"
          aria-label={`Priority for ${taskRef}: ${PRIORITY_LABELS[priority]}`}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm hover:bg-panel-raised",
            className,
          )}
        >
          <PriorityIcon priority={priority} />
          {showName && <PriorityName priority={priority} />}
        </button>
      }
    />
  );
}
