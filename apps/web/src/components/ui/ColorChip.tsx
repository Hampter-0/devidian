import { cn } from "../../lib/cn.js";

interface ColorChipProps {
  name: string;
  color: string;
  className?: string;
}

// A solid pill in its own colour with dark text, for labels and the options of a field.
export function ColorChip({ name, color, className }: ColorChipProps) {
  return (
    <span
      data-chip
      className={cn(
        "inline-flex h-6 max-w-full min-w-0 items-center rounded px-1.5 text-sm text-[#050505]",
        className,
      )}
      style={{ backgroundColor: color }}
    >
      <span className="truncate">{name}</span>
    </span>
  );
}
