import { taskRef, type TaskLink } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { cn } from "../../../lib/cn.js";

// The task that was made from a message.
export function MessageTask({ task }: { task: TaskLink }) {
  const ref = taskRef(task.projectKey, task.number);
  return (
    <Link
      to="/tasks/$ref"
      params={{ ref }}
      className="mt-1.5 flex h-8 w-fit max-w-full items-center gap-2 rounded-lg border border-border px-2.5 text-xs hover:border-text-muted/40 hover:bg-white/4"
    >
      <CircleCheck
        aria-hidden
        className={cn("size-4 shrink-0 text-text-muted", task.completed && "text-success")}
      />
      <span className="shrink-0 text-text-muted">{ref}</span>
      <span className={cn("truncate", task.completed && "text-text-muted line-through")}>
        {task.title}
      </span>
    </Link>
  );
}
