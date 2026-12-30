import type { Task } from "@devidian/shared";
import { Check, RefreshCcw, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";

type Answer = Exclude<Task["approval"], "pending">;

const ANSWERS: { answer: Answer; label: string; icon: ReactNode; on: string }[] = [
  {
    answer: "approved",
    label: "Approve",
    icon: <Check />,
    on: "border-success/40 bg-success/15 text-success",
  },
  {
    answer: "changes_requested",
    label: "Request changes",
    icon: <RefreshCcw />,
    on: "border-warning/40 bg-warning/15 text-warning",
  },
  {
    answer: "rejected",
    label: "Reject",
    icon: <X />,
    on: "border-danger/40 bg-danger/15 text-danger",
  },
];

// An approval ends with one of three answers; clicking the given one takes it back.
export function ApprovalButtons({ task }: { task: Task }) {
  const { actions } = useTaskListContext();

  function choose(answer: Answer) {
    if (task.approval === answer) {
      return actions.update(task, { approval: "pending", completed: false });
    }
    return actions.update(task, { approval: answer, completed: true });
  }

  return (
    <div className="flex shrink-0 gap-1">
      {ANSWERS.map(({ answer, label, icon, on }) => (
        <button
          key={answer}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={task.approval === answer}
          onClick={() => void choose(answer)}
          className={cn(
            "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2 text-sm text-text-muted hover:text-text [&_svg]:size-4",
            task.approval === answer && on,
          )}
        >
          {icon}
          {answer === "approved" && <span className="hidden @sm:inline">{label}</span>}
        </button>
      ))}
    </div>
  );
}
