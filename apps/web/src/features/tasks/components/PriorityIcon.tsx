import type { TaskPriority } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";

const BARS: Record<Exclude<TaskPriority, "urgent">, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

function barOpacity(bar: number, filled: number) {
  if (bar < filled) {
    return 1;
  }
  return 0.25;
}

// Bars like a signal meter; urgent is a red square with an exclamation mark.
export function PriorityIcon({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  if (priority === "urgent") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4 shrink-0", className)}>
        {/* A fixed colour, so menus that tint their icons keep it red. */}
        <rect x="1" y="1" width="14" height="14" rx="3.5" fill="var(--color-danger)" />
        <path
          d="M8 4.5v4.5M8 11.5v.01"
          stroke="var(--color-panel)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (priority === "none") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className={cn("size-4 shrink-0 text-text-muted", className)}
      >
        <path
          d="M2.5 8h2M7 8h2M11.5 8h2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  const filled = BARS[priority];
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4 shrink-0 text-text", className)}>
      {[0, 1, 2].map((bar) => (
        <rect
          key={bar}
          x={1.5 + bar * 5}
          y={10 - bar * 3.5}
          width="3"
          height={4.5 + bar * 3.5}
          rx="1"
          fill="currentColor"
          opacity={barOpacity(bar, filled)}
        />
      ))}
    </svg>
  );
}
