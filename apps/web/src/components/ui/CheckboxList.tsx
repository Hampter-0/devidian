import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export interface CheckboxOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface CheckboxListProps {
  label: string;
  name: string;
  options: CheckboxOption[];
  defaultValues?: string[];
  hint?: string;
  // Side by side and all in view, for a few short ones.
  inColumns?: boolean;
}

export function CheckboxList({
  label,
  name,
  options,
  defaultValues = [],
  hint,
  inColumns = false,
}: CheckboxListProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div
        className={cn(
          "rounded-lg border border-border bg-panel-raised p-1.5",
          inColumns && "grid gap-1 sm:grid-cols-2",
          !inColumns && "max-h-60 space-y-1 overflow-y-auto",
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-white/5"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={defaultValues.includes(option.value)}
              className="size-4 cursor-pointer accent-obsidian-500"
            />
            {option.icon}
            <span className="min-w-0">
              <span className="block truncate">{option.label}</span>
              {option.description && (
                <span className="block truncate text-xs text-text-muted">{option.description}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      {hint && <p className="text-sm text-text-muted">{hint}</p>}
    </fieldset>
  );
}
