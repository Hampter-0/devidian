import type { Label } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";

// A calm grey block with the colour as a small square, so many labels in a row don't shout.
export function LabelChip({ label, className }: { label: Label; className?: string }) {
  return (
    <span
      data-chip
      className={cn(
        "inline-flex h-6 max-w-36 min-w-0 items-center gap-1.5 rounded-md bg-border px-1.5 text-xs text-text",
        className,
      )}
    >
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-[3px]"
        style={{ backgroundColor: label.color }}
      />
      <span className="truncate">{label.name}</span>
    </span>
  );
}
