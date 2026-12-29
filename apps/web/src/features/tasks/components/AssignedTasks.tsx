import { taskRef, type Task } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { DateLabel } from "../dates/DateLabel.js";

const SHOWN = 20;

interface AssignedTasksProps {
  tasks: Task[];
  // By key.
  projectNames: Map<string, string>;
}

// The tasks of someone, to open.
export function AssignedTasks({ tasks, projectNames }: AssignedTasksProps) {
  const [all, setAll] = useState(false);
  const today = todayIsoDate();
  let shown = tasks;
  if (!all) {
    shown = tasks.slice(0, SHOWN);
  }
  if (tasks.length === 0) {
    return <Card className="text-sm text-text-muted">No open tasks that you can see.</Card>;
  }
  return (
    <Card className="p-0">
      <ul className="divide-y divide-border">
        {shown.map((task) => {
          const ref = taskRef(task.projectKey, task.number);
          return (
            <li key={task.id}>
              <Link
                to="/tasks/$ref"
                params={{ ref }}
                className="flex min-h-11 items-center gap-3 px-4 py-2 text-sm hover:bg-white/5"
              >
                <span className="min-w-0 flex-1 truncate">{task.title}</span>
                <span className="hidden max-w-40 truncate text-xs text-text-muted sm:block">
                  {projectNames.get(task.projectKey) ?? "My tasks"}
                </span>
                {(task.dueDate ?? task.startDate) && (
                  <span className="flex shrink-0 items-center gap-1 text-xs">
                    <DateLabel dates={task} completed={false} placeholder="" today={today} />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {shown.length < tasks.length && (
        <div className="border-t border-border p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAll(true);
            }}
          >
            Show all {tasks.length}
          </Button>
        </div>
      )}
    </Card>
  );
}
