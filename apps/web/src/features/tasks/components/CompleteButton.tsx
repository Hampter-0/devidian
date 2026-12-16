import { cn } from "../../../lib/cn.js";

interface CompleteButtonProps {
  completed: boolean;
  taskRef: string;
  onToggle: () => void;
}

// Drawn as SVG, so the circle stays round at any display scaling.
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
        "group/check size-5 shrink-0 cursor-pointer text-text-muted/70 transition-colors hover:text-success",
        completed && "text-success",
      )}
    >
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <circle
          cx="10"
          cy="10"
          r="9.25"
          strokeWidth="1.5"
          stroke="currentColor"
          className={cn("fill-transparent", completed && "fill-current")}
        />
        <path
          d="M6 10.4 8.6 13 14 7.6"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            "stroke-transparent group-hover/check:stroke-current",
            completed && "stroke-white group-hover/check:stroke-white",
          )}
        />
      </svg>
    </button>
  );
}
