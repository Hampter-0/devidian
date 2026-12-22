import { taskRef, type Task } from "@devidian/shared";
import { Link as LinkIcon, Maximize2, MoreHorizontal, Plus, UserPlus, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { ApprovalButtons } from "./ApprovalButtons.js";
import { CompleteButton } from "./CompleteButton.js";
import { LikeButton } from "./LikeButton.js";
import { MarkCompleteButton } from "./MarkCompleteButton.js";
import { panelMenu } from "./panel-menu.js";

const SHOWN = 3;

function Collaborators({ task, onShare }: { task: Task; onShare: () => void }) {
  return (
    <button
      type="button"
      aria-label="Collaborators"
      title="Collaborators"
      onClick={onShare}
      className="mr-1 hidden cursor-pointer items-center -space-x-1.5 sm:flex"
    >
      {task.collaborators.slice(0, SHOWN).map((person) => (
        <Avatar
          key={person.id}
          name={person.name}
          src={person.image}
          size="sm"
          className="ring-2 ring-panel"
        />
      ))}
      <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-text-muted/60 bg-panel text-text-muted hover:text-text">
        <Plus className="size-3.5" />
      </span>
    </button>
  );
}

interface PanelHeaderProps {
  task: Task;
  page: boolean;
  // Once the task's name has scrolled away.
  showsTitle: boolean;
  onAddSubtask: () => void;
  onClose: () => void;
}

export function PanelHeader({ task, page, showsTitle, onAddSubtask, onClose }: PanelHeaderProps) {
  const context = useTaskListContext();
  const { actions, dialogs, urlOf } = context;
  const ref = taskRef(task.projectKey, task.number);
  function share() {
    dialogs.show("share", task);
  }
  return (
    <div className="flex shrink-0 items-center gap-0.5 border-b border-border px-5 py-3 print:hidden">
      {!showsTitle && task.type === "approval" && <ApprovalButtons task={task} />}
      {showsTitle && (
        <div className="flex min-w-0 items-center gap-2">
          <CompleteButton
            type={task.type}
            approval={task.approval}
            completed={task.completed}
            taskRef={ref}
            onToggle={() => void actions.toggle(task)}
          />
          <span className="truncate text-sm font-medium">{task.title}</span>
        </div>
      )}
      {!showsTitle && task.type !== "approval" && (
        <MarkCompleteButton completed={task.completed} onToggle={() => void actions.toggle(task)} />
      )}
      <span className="mr-2 ml-auto hidden pl-2 text-xs whitespace-nowrap text-text-muted tabular-nums sm:block">
        {!showsTitle && ref}
      </span>
      <Collaborators task={task} onShare={share} />
      <Button
        variant="secondary"
        size="sm"
        className="mr-1 ml-auto px-2.5 sm:ml-0"
        aria-label="Share"
        onClick={share}
      >
        <UserPlus />
        <span className="hidden sm:inline">Share</span>
      </Button>
      <LikeButton task={task} className="h-9 min-w-9" />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Copy task link"
        title="Copy task link"
        onClick={() => void navigator.clipboard.writeText(urlOf(task))}
      >
        <LinkIcon />
      </Button>
      {!page && (
        <Link
          to="/tasks/$ref"
          params={{ ref }}
          aria-label="Full screen"
          title="Full screen"
          className="hidden size-9 items-center justify-center rounded-lg text-text-muted hover:bg-panel-raised hover:text-text sm:inline-flex"
        >
          <Maximize2 className="size-4" />
        </Link>
      )}
      <DropdownMenu
        align="end"
        items={panelMenu(task, context, onAddSubtask)}
        trigger={
          <Button variant="ghost" size="icon" aria-label="More actions" title="More actions">
            <MoreHorizontal />
          </Button>
        }
      />
      <Button variant="ghost" size="icon" aria-label="Close details" onClick={onClose}>
        <X />
      </Button>
    </div>
  );
}
