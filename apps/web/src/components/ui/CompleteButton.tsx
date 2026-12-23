import type { Task } from "@devidian/shared";
import { cn } from "../../lib/cn.js";

interface CompleteButtonProps {
  completed: boolean;
  taskRef: string;
  // Milestones show as a diamond and approvals as a rounded square.
  type?: Task["type"];
  approval?: Task["approval"];
  className?: string;
  onToggle: () => void;
}

const APPROVAL_TONES: Record<Task["approval"], string> = {
  pending: "",
  approved: "text-success",
  changes_requested: "text-warning",
  rejected: "text-danger",
};

function Outline({ type, className }: { type: Task["type"]; className: string }) {
  const line = { strokeWidth: 1.5, stroke: "currentColor", className };
  if (type === "milestone") {
    return <path d="M10 1.2 18.8 10 10 18.8 1.2 10Z" strokeLinejoin="round" {...line} />;
  }
  if (type === "approval") {
    return <rect x="1.5" y="1.5" width="17" height="17" rx="4.5" {...line} />;
  }
  return <circle cx="10" cy="10" r="9.25" {...line} />;
}

// Drawn as SVG, so the circle stays round at any display scaling.
export function CompleteButton(props: CompleteButtonProps) {
  const { completed, taskRef, type = "task", approval = "pending", className, onToggle } = props;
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
        "group/check relative size-4 shrink-0 cursor-pointer text-text-muted transition-colors hover:text-success",
        completed && "text-success",
        type === "approval" && APPROVAL_TONES[approval],
        className,
      )}
    >
      <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
        <Outline type={type} className={cn("fill-transparent", completed && "fill-current")} />
        <path
          d="M6 10.4 8.6 13 14 7.6"
          fill="none"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("stroke-current", completed && "stroke-white")}
        />
      </svg>
    </button>
  );
}
