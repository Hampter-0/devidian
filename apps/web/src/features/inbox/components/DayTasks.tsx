import { taskRef, type InboxTask } from "@devidian/shared";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { cn } from "../../../lib/cn.js";
import { dueLabel, dueTone, type DueTone } from "../../../lib/due-date.js";

const TONES: Record<DueTone, string> = {
  overdue: "text-danger",
  soon: "text-success",
  later: "text-text-muted",
};

function DueText({ task, today }: { task: InboxTask; today: string }) {
  if (!task.dueDate) {
    return null;
  }
  const label = `${dueLabel(task.dueDate, today)} ${task.dueTime ?? ""}`.trim();
  let tone = "text-text-muted";
  if (!task.completed) {
    tone = TONES[dueTone(task.dueDate, today, task.dueTime)];
  }
  return <span className={cn("shrink-0 text-xs", tone)}>{label}</span>;
}

interface DayTasksProps {
  tasks: InboxTask[];
  today: string;
  onOpen: (task: InboxTask) => void;
  onToggle: (task: InboxTask) => void;
}

// What was due on the day of the list; tick a task off or open it from here.
export function DayTasks({ tasks, today, onOpen, onToggle }: DayTasksProps) {
  return (
    <ul className="relative mt-2 divide-y divide-border rounded-lg border border-border">
      {tasks.map((task) => (
        <li key={task.id} className="flex h-9 items-center gap-2.5 px-3 hover:bg-white/4">
          <CompleteButton
            completed={task.completed}
            taskRef={taskRef(task.projectKey, task.number)}
            onToggle={() => {
              onToggle(task);
            }}
          />
          <button
            type="button"
            onClick={() => {
              onOpen(task);
            }}
            className={cn(
              "h-full min-w-0 flex-1 cursor-pointer truncate text-left text-sm",
              task.completed && "text-text-muted line-through",
            )}
          >
            {task.title}
          </button>
          <DueText task={task} today={today} />
        </li>
      ))}
    </ul>
  );
}
