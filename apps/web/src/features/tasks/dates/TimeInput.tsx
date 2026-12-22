import { Plus, X } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { parseTimeText } from "../../../lib/date-text.js";
import { PICKER_INPUT } from "./DateInput.js";
import { TimeOptions } from "./TimeOptions.js";

interface TimeInputProps {
  label: string;
  value: string | null;
  startsOpen?: boolean;
  onChange: (time: string | null) => void;
}

const TIMES = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  return `${hours}:${["00", "30"][index % 2] ?? "00"}`;
});

// The first half hour from now, where a list without a time opens.
function upcoming() {
  const now = new Date().toTimeString().slice(0, 5);
  return Math.max(
    0,
    TIMES.findIndex((time) => time >= now),
  );
}

export function TimeInput({ label, value, startsOpen = false, onChange }: TimeInputProps) {
  const [open, setOpen] = useState(startsOpen);
  const [used, setUsed] = useState(startsOpen);
  const [at, setAt] = useState(() => Math.max(TIMES.indexOf(value ?? ""), upcoming()));
  const [text, setText] = useState(value ?? "");

  function choose(time: string | null) {
    setOpen(false);
    setText(time ?? "");
    if (time !== value) {
      onChange(time);
    }
  }

  function save() {
    if (text.trim() === "") {
      choose(null);
      return;
    }
    choose(parseTimeText(text) ?? value);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      setOpen(true);
      setAt((at + step + TIMES.length) % TIMES.length);
      setText(TIMES[(at + step + TIMES.length) % TIMES.length] ?? "");
      return;
    }
    if (event.key === "Enter") {
      save();
    }
  }

  if (!value && !used) {
    return (
      <button
        type="button"
        onClick={() => {
          setUsed(true);
          setOpen(true);
        }}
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
        autoFocus={used}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-autocomplete="list"
        placeholder={label}
        value={text}
        onClick={() => {
          setOpen(true);
        }}
        onChange={(event) => {
          const typed = event.target.value;
          setText(typed);
          setOpen(true);
          const match = TIMES.findIndex((time) => time >= (parseTimeText(typed) ?? "24"));
          setAt(Math.max(match, 0));
        }}
        onKeyDown={handleKeyDown}
        onBlur={save}
        className={cn(PICKER_INPUT, value && "pr-8")}
      />
      {value && (
        <button
          type="button"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={() => {
            choose(null);
          }}
          className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-border/70 hover:text-text"
        >
          <X className="size-3.5" />
        </button>
      )}
      {open && <TimeOptions times={TIMES} at={at} label={label} onChoose={choose} />}
    </div>
  );
}
