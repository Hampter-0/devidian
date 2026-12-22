import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { PICKER_INPUT } from "./DateInput.js";

interface DurationFieldProps {
  days: number | undefined;
  onChange: (days: number) => void;
}

const DAYS_MAX = 999;

function caption(days: number | undefined, open: boolean) {
  if (days === undefined || open) {
    return "Set task duration";
  }
  return `Task duration is ${String(days)}d`;
}

function inDays(days: number | undefined) {
  if (days === undefined) {
    return "";
  }
  return `${String(days)}d`;
}

// How many working days the task takes; sets one date from the other.
export function DurationField({ days, onChange }: DurationFieldProps) {
  const [open, setOpen] = useState(false);

  function save(field: HTMLInputElement) {
    const typed = Number.parseInt(field.value, 10);
    if (!typed || typed < 1 || typed > DAYS_MAX || typed === days) {
      field.value = inDays(days);
      return;
    }
    onChange(typed);
  }

  return (
    <div className="mt-1 mb-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className={cn(
          "flex h-7 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-xs font-medium text-text-muted hover:bg-border/70 hover:text-text",
          open && "bg-panel-raised text-text",
        )}
      >
        <ChevronRight className={cn("size-3 fill-current", open && "rotate-90")} />
        {caption(days, open)}
      </button>
      {open && (
        <input
          key={days}
          autoFocus
          inputMode="numeric"
          aria-label="Duration in working days"
          placeholder="e.g. 3d"
          defaultValue={inDays(days)}
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          onBlur={(event) => {
            save(event.currentTarget);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              save(event.currentTarget);
            }
          }}
          className={cn(PICKER_INPUT, "mt-1.5")}
        />
      )}
    </div>
  );
}
