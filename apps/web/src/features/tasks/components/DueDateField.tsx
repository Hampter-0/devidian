import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { DateSide } from "./DateSide.js";
import { dueLabel, dueTone, type DueTone } from "../due-date.js";

interface Dates {
  dueDate?: string | null;
  startDate?: string | null;
}

type Side = "start" | "due";

interface DueDateFieldProps {
  dueDate: string | null;
  startDate: string | null;
  completed: boolean;
  taskRef: string;
  placeholder?: string;
  className?: string;
  onChange: (dates: Dates) => void;
}

const tones: Record<DueTone, string> = {
  overdue: "text-danger",
  soon: "text-success",
  later: "text-text",
};

interface ShownProps {
  dueDate: string | null;
  startDate: string | null;
  completed: boolean;
  placeholder: string;
  today: string;
}

function rangeLabel(startDate: string | null, dueDate: string | null, today: string) {
  const days = [startDate, dueDate].filter((day) => day !== null);
  return days.map((day) => dueLabel(day, today)).join(" – ");
}

function toneOf(dueDate: string | null, completed: boolean, today: string) {
  if (!dueDate || completed) {
    return undefined;
  }
  return tones[dueTone(dueDate, today)];
}

// A start after the due date, or the other way around, takes the other one along.
function withSide(side: Side, day: string, dates: Required<Dates>): Dates {
  if (side === "due" && dates.startDate && dates.startDate > day) {
    return { dueDate: day, startDate: day };
  }
  if (side === "due") {
    return { dueDate: day };
  }
  if (dates.dueDate && dates.dueDate < day) {
    return { dueDate: day, startDate: day };
  }
  return { startDate: day };
}

function Shown({ dueDate, startDate, completed, placeholder, today }: ShownProps) {
  if (!dueDate && !startDate) {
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
    <span className={cn("truncate", toneOf(dueDate, completed, today))}>
      {rangeLabel(startDate, dueDate, today)}
    </span>
  );
}

// The calendar shows the days in between while it sets the due date.
function rangeStart(side: Side, startDate: string | null) {
  if (side === "start") {
    return null;
  }
  return startDate;
}

export function DueDateField({
  dueDate,
  startDate,
  completed,
  taskRef,
  placeholder = "",
  className,
  onChange,
}: DueDateFieldProps) {
  const [open, setOpen] = useState(false);
  // Which of the two the calendar sets.
  const [side, setSide] = useState<Side>("due");
  const today = todayIsoDate();
  const picked = { start: startDate, due: dueDate }[side];

  function choose(day: string) {
    onChange(withSide(side, day, { dueDate, startDate }));
    if (side === "start") {
      setSide("due");
      return;
    }
    setOpen(false);
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setSide("due");
        setOpen(next);
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Due date for ${taskRef}`}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm text-text-muted hover:bg-panel-raised",
            className,
          )}
        >
          <Shown
            dueDate={dueDate}
            startDate={startDate}
            completed={completed}
            placeholder={placeholder}
            today={today}
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-label={`Pick a due date for ${taskRef}`}
          className="z-50 w-72 space-y-3 rounded-xl border border-border bg-panel p-3 shadow-xl shadow-black/40"
        >
          <div className="grid grid-cols-2 gap-2">
            <DateSide
              label="Start date"
              value={startDate}
              active={side === "start"}
              today={today}
              onPick={() => {
                setSide("start");
              }}
              onClear={() => {
                onChange({ startDate: null });
              }}
            />
            <DateSide
              label="Due date"
              value={dueDate}
              active={side === "due"}
              today={today}
              onPick={() => {
                setSide("due");
              }}
              onClear={() => {
                onChange({ dueDate: null });
              }}
            />
          </div>
          <Calendar
            key={side}
            value={picked}
            near={dueDate ?? startDate}
            from={rangeStart(side, startDate)}
            today={today}
            onSelect={choose}
          />
          <div className="flex justify-end border-t border-border pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!dueDate && !startDate}
              onClick={() => {
                setOpen(false);
                onChange({ dueDate: null, startDate: null });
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
