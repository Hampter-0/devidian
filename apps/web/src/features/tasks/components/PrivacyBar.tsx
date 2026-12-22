import type { Task } from "@devidian/shared";
import { Globe, Lock, UsersRound } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";

function privateText(task: Task, userId: string) {
  if (task.projects.length > 0) {
    const names = task.projects.map((project) => project.name).join(", ");
    return `Visible to everyone in ${names}.`;
  }
  const people = [...task.assignees, ...task.collaborators];
  if (people.some((person) => person.id !== userId)) {
    return "Only the people on this task can see it.";
  }
  return "This task is private to you.";
}

function PrivateIcon({ task }: { task: Task }) {
  if (task.projects.length > 0) {
    return <UsersRound className="size-4 shrink-0" />;
  }
  return <Lock className="size-4 shrink-0" />;
}

// Says who can see the task, with a button to open it to the workspace or close it again.
export function PrivacyBar({ task }: { task: Task }) {
  const { workspaceName, userId, actions } = useTaskListContext();
  if (task.parentId) {
    return null;
  }
  if (task.isPublic) {
    return (
      <div className="flex min-h-10 items-center gap-2 bg-panel-raised px-5 py-1.5 text-sm text-text-muted print:hidden">
        <Globe className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">This task is visible to {workspaceName}.</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void actions.update(task, { isPublic: false })}
        >
          Make private
        </Button>
      </div>
    );
  }
  return (
    <div className="flex min-h-10 items-center gap-2 bg-panel-raised px-5 py-1.5 text-sm text-text-muted print:hidden">
      <PrivateIcon task={task} />
      <span className="min-w-0 flex-1">{privateText(task, userId)}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => void actions.update(task, { isPublic: true })}
      >
        Make public
      </Button>
    </div>
  );
}
