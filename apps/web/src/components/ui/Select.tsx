import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { cn } from "../../lib/cn.js";
import { Label } from "./Label.js";

type SelectProps = ComponentProps<"select"> & {
  label: string;
  options: { value: string; label: string }[];
  hint?: string;
};

export function Select({ label, options, hint, className, ...props }: SelectProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <select
          id={id}
          className={cn(
            "h-11 w-full cursor-pointer appearance-none rounded-lg border border-border bg-panel-raised pr-9 pl-3.5 text-sm text-text transition-colors hover:border-text-muted/40 focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted" />
      </div>
      {hint && <p className="text-sm text-text-muted">{hint}</p>}
    </div>
  );
}
