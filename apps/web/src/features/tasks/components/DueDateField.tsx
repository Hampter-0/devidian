import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { dueLabel, dueTone, type DueTone } from "../due-date.js";

interface DueDateFieldProps {
  dueDate: string | null;
  completed: boolean;
  taskRef: string;
  placeholder?: string;
  className?: string;
  onChange: (dueDate: string | null) => void;
}

const tones: Record<DueTone, string> = {
  overdue: "text-danger",
  soon: "text-success",
  later: "text-text",
};

interface ShownProps {
  dueDate: string | null;
  completed: boolean;
  placeholder: string;
  today: string;
}

function Shown({ dueDate, completed, placeholder, today }: ShownProps) {
  if (!dueDate) {
    return (
      <>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-text-muted/60">
          <CalendarDays className="size-3.5" />
        </span>
        {placeholder && <span>{placeholder}</span>}
      </>
    );
  }
  return (
    <span className={cn("truncate", !completed && tones[dueTone(dueDate, today)])}>
      {dueLabel(dueDate, today)}
    </span>
  );
}

export function DueDateField({
  dueDate,
  completed,
  taskRef,
  placeholder = "",
  className,
  onChange,
}: DueDateFieldProps) {
  const [open, setOpen] = useState(false);
  const today = todayIsoDate();

  function choose(next: string | null) {
    setOpen(false);
    onChange(next);
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Due date for ${taskRef}`}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm text-text-muted hover:bg-panel-raised",
            className,
          )}
        >
          <Shown dueDate={dueDate} completed={completed} placeholder={placeholder} today={today} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          aria-label={`Pick a due date for ${taskRef}`}
          className="z-50 w-72 space-y-3 rounded-xl border border-border bg-panel p-3 shadow-xl shadow-black/40"
        >
          <div className="rounded-lg border border-border px-3 py-2 text-sm">
            <span className="text-text-muted">Due date</span>
            {dueDate && <span className="float-right">{dueLabel(dueDate, today)}</span>}
          </div>
          <Calendar value={dueDate} today={today} onSelect={choose} />
          <div className="flex justify-end border-t border-border pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!dueDate}
              onClick={() => {
                choose(null);
              }}
            >
              Clear
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
