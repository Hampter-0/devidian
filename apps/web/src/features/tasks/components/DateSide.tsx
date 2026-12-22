import { Plus, X } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { dueLabel } from "../due-date.js";

interface DateSideProps {
  label: string;
  value: string | null;
  active: boolean;
  today: string;
  onPick: () => void;
  onClear: () => void;
}

// One end of a task's dates in the date picker; the active one follows the calendar.
export function DateSide({ label, value, active, today, onPick, onClear }: DateSideProps) {
  return (
    <div
      className={cn(
        "flex h-9 items-center rounded-lg border border-border text-sm",
        active && "border-obsidian-500",
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={onPick}
        className={cn(
          "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 px-2 text-left",
          !value && "text-text-muted",
        )}
      >
        {!value && !active && <Plus className="size-3.5 shrink-0" />}
        <span className="truncate">{(value && dueLabel(value, today)) ?? label}</span>
      </button>
      {value && (
        <button
          type="button"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onClear}
          className="mr-1 cursor-pointer rounded p-1 text-text-muted hover:bg-border/70 hover:text-text"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
