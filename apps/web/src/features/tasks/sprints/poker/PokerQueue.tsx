import { taskRef, type Task } from "@devidian/shared";
import { useState } from "react";
import { Switch } from "../../../../components/ui/Switch.js";
import { cn } from "../../../../lib/cn.js";
import { estimateLabel } from "../../priority-labels.js";

interface PokerQueueProps {
  // Everything that can be estimated, in the order of the planning.
  tasks: Task[];
  currentId: string | null;
  onPick: (task: Task) => void;
}

// The tasks to estimate; picking one puts it on the table for everyone.
export function PokerQueue({ tasks, currentId, onPick }: PokerQueueProps) {
  const [all, setAll] = useState(false);
  const shown = tasks.filter(({ id, estimate }) => all || estimate === null || id === currentId);
  return (
    <section
      aria-label="Tasks to estimate"
      className="flex max-h-64 shrink-0 flex-col border-border max-md:border-b md:max-h-none md:w-80 md:border-r"
    >
      <div className="flex items-center justify-between gap-3 px-6 py-3 text-sm">
        <h2 className="font-medium">To estimate</h2>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
          Estimated too
          <Switch checked={all} onCheckedChange={setAll} />
        </label>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {shown.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              aria-current={task.id === currentId || undefined}
              onClick={() => {
                onPick(task);
              }}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-white/4",
                task.id === currentId && "bg-obsidian-500/15",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{task.title}</span>
                <span className="text-xs text-text-muted">
                  {taskRef(task.projectKey, task.number)} · {task.sprint?.name ?? "Backlog"}
                </span>
              </span>
              {task.estimate !== null && (
                <span className="rounded bg-border px-1.5 text-xs">
                  {estimateLabel(task.estimate)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="px-6 pb-4 text-sm text-text-muted">Every open task has an estimate.</p>
      )}
    </section>
  );
}
