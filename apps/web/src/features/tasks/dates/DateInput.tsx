import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "../../../lib/cn.js";
import { parseDateText, shortDate } from "../../../lib/date-text.js";

interface DateInputProps {
  label: string;
  value: string | null;
  // The one the calendar sets.
  active: boolean;
  today: string;
  onActivate: () => void;
  onChange: (day: string) => void;
  onClear: () => void;
}

export const PICKER_INPUT =
  "h-9 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none placeholder:text-text-muted hover:border-text-muted/40 focus:border-text-muted";

// One end of a task's dates: type a day, or pick it in the calendar while this has the focus.
export function DateInput({
  label,
  value,
  active,
  today,
  onActivate,
  onChange,
  onClear,
}: DateInputProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (active) {
      input.current?.focus();
    }
  }, [active, value]);

  function save(field: HTMLInputElement) {
    const day = parseDateText(field.value, today);
    if (field.value.trim() === "" && value) {
      onClear();
      return;
    }
    if (!day || day === value) {
      field.value = (value && shortDate(value)) ?? "";
      return;
    }
    onChange(day);
  }

  if (!value && !active) {
    return (
      <button
        type="button"
        onClick={onActivate}
        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-text-muted hover:bg-border/70 hover:text-text"
      >
        <Plus className="size-3.5 shrink-0" />
        {label}
      </button>
    );
  }
  return (
    <div className="relative">
      <input
        key={value}
        ref={input}
        aria-label={label}
        placeholder={label}
        defaultValue={(value && shortDate(value)) ?? ""}
        onFocus={onActivate}
        onBlur={(event) => {
          save(event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            save(event.currentTarget);
          }
        }}
        className={cn(PICKER_INPUT, value && "pr-8")}
      />
      {value && (
        <button
          type="button"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onClear}
          className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-border/70 hover:text-text"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
