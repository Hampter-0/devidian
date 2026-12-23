import { cn } from "../../lib/cn.js";

interface SegmentsProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

// A few choices next to each other, of which one is on.
export function Segments<T extends string>({ label, value, options, onChange }: SegmentsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex h-8 items-center gap-0.5 rounded-lg border border-border p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => {
            onChange(option.value);
          }}
          className={cn(
            "h-full cursor-pointer rounded-md px-2.5 text-sm font-medium text-text-muted hover:text-text",
            option.value === value && "bg-panel-raised text-text",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
