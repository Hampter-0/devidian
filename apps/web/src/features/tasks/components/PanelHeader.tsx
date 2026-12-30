import { taskRef, type Task } from "@devidian/shared";
import { Link as LinkIcon, Maximize2, MoreHorizontal, UserPlus, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskFiles } from "../files/use-task-files.js";
import { useTaskListContext } from "../task-list-context.js";
import { ApprovalButtons } from "./ApprovalButtons.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";
import { LikeButton } from "./LikeButton.js";
import { MarkCompleteButton } from "./MarkCompleteButton.js";
import { MembersCard } from "./MembersCard.js";
import { panelMenu } from "./panel-menu.js";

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
  const files = useTaskFiles();
  const { actions, dialogs, shownRef, urlOf } = context;
  const ref = taskRef(task.projectKey, task.number);
  function share() {
    dialogs.show("share", task);
  }
  return (
    <div
      data-part="header"
      className="@container flex shrink-0 items-center gap-0.5 border-b border-border px-4 py-3 print:hidden"
    >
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
      <span className="mr-2 ml-auto hidden min-w-0 truncate pl-2 text-xs text-text-muted tabular-nums sm:block">
        {!showsTitle && shownRef(task)}
      </span>
      <MembersCard task={task} />
      <Button
        variant="secondary"
        size="sm"
        className="mr-1 ml-auto shrink-0 px-2.5 sm:ml-0"
        aria-label="Share"
        title="Share"
        onClick={share}
      >
        <UserPlus />
        <span className="hidden @2xl:inline">Share</span>
      </Button>
      <LikeButton task={task} className="h-8 min-w-8" />
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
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
          className="hidden size-8 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-panel-raised hover:text-text sm:inline-flex"
        >
          <Maximize2 className="size-4" />
        </Link>
      )}
      <DropdownMenu
        align="end"
        items={panelMenu(task, context, { onAddSubtask, onAddFiles: files.pick })}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="More actions"
            title="More actions"
          >
            <MoreHorizontal />
          </Button>
        }
      />
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label="Close details"
        title="Close"
        onClick={onClose}
      >
        <X />
      </Button>
    </div>
  );
}
