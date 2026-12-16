import type { Label } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { LabelChip } from "./LabelChip.js";

interface LabelChipsProps {
  labels: Label[];
  // Shows this many and a count of the rest, so a row keeps room for the title.
  max?: number;
  // Onto more lines when they don't fit; otherwise the chips shrink and cut their names off.
  wrap?: boolean;
}

export function LabelChips({ labels, max = labels.length, wrap = false }: LabelChipsProps) {
  const extra = labels.length - max;
  return (
    <span className={cn("flex min-w-0 items-center gap-1", wrap && "flex-wrap")}>
      {labels.slice(0, max).map((label) => (
        <LabelChip key={label.id} label={label} />
      ))}
      {extra > 0 && <span className="shrink-0 text-xs text-text-muted">+{extra}</span>}
    </span>
  );
}
