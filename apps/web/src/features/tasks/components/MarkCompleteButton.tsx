import { Check } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface MarkCompleteButtonProps {
  completed: boolean;
  onToggle: () => void;
}

function label(completed: boolean) {
  if (completed) {
    return "Completed";
  }
  return "Mark complete";
}

export function MarkCompleteButton({ completed, onToggle }: MarkCompleteButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={completed}
      onClick={onToggle}
      className={cn(
        "inline-flex h-8 shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg border border-border px-3 text-sm text-text-muted transition-colors hover:border-success hover:text-success [&_svg]:size-4",
        completed && "border-success/40 bg-success/15 text-success",
      )}
    >
      <Check />
      {label(completed)}
    </button>
  );
}
