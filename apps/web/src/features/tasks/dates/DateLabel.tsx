import type { TaskDates } from "@devidian/shared";
import { CalendarDays, Repeat } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { dueTone, rangeLabel, type DueTone } from "../../../lib/due-date.js";

interface DateLabelProps {
  dates: TaskDates;
  completed: boolean;
  placeholder: string;
  today: string;
  showIcon?: boolean;
}

const TONES: Record<DueTone, string> = {
  overdue: "text-danger",
  soon: "text-success",
  later: "text-text",
};

function toneOf({ dueDate, dueTime }: TaskDates, completed: boolean, today: string) {
  if (!dueDate || completed) {
    return undefined;
  }
  return TONES[dueTone(dueDate, today, dueTime)];
}

// When a task is due, as it shows in lists, cards and the details.
export function DateLabel(props: DateLabelProps) {
  const { dates, completed, placeholder, today, showIcon = false } = props;
  if (!dates.dueDate && !dates.startDate) {
    return (
      <>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-text-muted/60">
          <CalendarDays className="size-3.5" />
        </span>
        {placeholder && <span>{placeholder}</span>}
      </>
    );
  }
  const tone = toneOf(dates, completed, today);
  return (
    <>
      {showIcon && (
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full border border-current",
            tone,
          )}
        >
          <CalendarDays className="size-3.5" />
        </span>
      )}
      <span className={cn("truncate", tone)}>{rangeLabel(dates, today)}</span>
      {dates.repeat && <Repeat aria-label="Repeats" className="-ml-0.5 size-3 shrink-0" />}
    </>
  );
}
