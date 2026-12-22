import type { Task } from "@devidian/shared";
import { Popover } from "radix-ui";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import type { DateChanges } from "../dates/date-changes.js";
import { DateLabel } from "../dates/DateLabel.js";
import { DatePicker } from "../dates/DatePicker.js";

interface DueDateFieldProps {
  task: Task;
  taskRef: string;
  placeholder?: string;
  showIcon?: boolean;
  className?: string;
  onChange: (changes: DateChanges) => void;
}

export function DueDateField({
  task,
  taskRef,
  placeholder = "",
  showIcon,
  className,
  onChange,
}: DueDateFieldProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Due date for ${taskRef}`}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm text-text-muted hover:bg-panel-raised",
            className,
          )}
        >
          <DateLabel
            dates={task}
            completed={task.completed}
            placeholder={placeholder}
            today={todayIsoDate()}
            showIcon={showIcon}
          />
        </button>
      </Popover.Trigger>
      <PopoverPanel
        aria-label={`Pick a due date for ${taskRef}`}
        className="w-70"
        // The picker puts the focus on the date the calendar sets.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <DatePicker dates={task} onChange={onChange} />
      </PopoverPanel>
    </Popover.Root>
  );
}
