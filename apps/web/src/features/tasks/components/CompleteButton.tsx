import { Check } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface CompleteButtonProps {
  completed: boolean;
  taskRef: string;
  onToggle: () => void;
}

export function CompleteButton({ completed, taskRef, onToggle }: CompleteButtonProps) {
  let label = `Mark ${taskRef} complete`;
  if (completed) {
    label = `Mark ${taskRef} incomplete`;
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={completed}
      onClick={onToggle}
      className={cn(
        "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-text-muted/60 text-transparent transition-colors hover:border-success hover:text-success",
        completed && "border-success bg-success text-white hover:text-white",
      )}
    >
      <Check className="size-3" strokeWidth={3} />
    </button>
  );
}
