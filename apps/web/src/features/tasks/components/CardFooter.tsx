import { taskRef, type Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { AttachmentCount } from "../files/AttachmentCount.js";
import { useTaskListContext } from "../task-list-context.js";
import type { Column } from "../use-list-options.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { CommentCount } from "./CommentCount.js";
import { DueDateField } from "./DueDateField.js";
import { LikeButton } from "./LikeButton.js";
import { PriorityIcon } from "./PriorityIcon.js";
import { SubtaskCount } from "./SubtaskCount.js";

// An empty assignee or due date only shows under the pointer. Touch screens have no hover, so
// there they stay away and the card's details set them.
const ON_HOVER =
  "pointer-events-none opacity-0 focus-visible:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 data-[state=open]:pointer-events-auto data-[state=open]:opacity-100";

const LIKE_ON_HOVER = "hidden md:group-hover:flex md:group-focus-within:flex";

interface CardFooterProps {
  task: Task;
  subtasksOpen: boolean;
  onToggleSubtasks: () => void;
}

// The bottom of a card: who, when, its subtasks and its id.
export function CardFooter({ task, subtasksOpen, onToggleSubtasks }: CardFooterProps) {
  const context = useTaskListContext();
  const { peopleFor, actions } = context;
  const ref = taskRef(task.projectKey, task.number);
  const shows = (column: Column) => context.columns.includes(column);
  return (
    <div className="relative z-10 mt-4 -mr-2 -mb-1 flex min-h-7 flex-wrap items-center gap-1 text-xs">
      {shows("assignees") && (
        <AssigneePicker
          className={cn("-ml-1", task.assignees.length === 0 && [ON_HOVER, "order-1"])}
          assignees={task.assignees}
          people={peopleFor(task.projectKey)}
          taskRef={ref}
          onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
        />
      )}
      {shows("due") && (
        <DueDateField
          className={cn("h-7 text-xs", !task.dueDate && !task.startDate && [ON_HOVER, "order-1"])}
          task={task}
          taskRef={ref}
          onChange={(dates) => void actions.update(task, dates)}
        />
      )}
      <SubtaskCount taskId={task.id} open={subtasksOpen} onToggle={onToggleSubtasks} />
      <CommentCount count={task.commentCount} />
      <AttachmentCount count={task.attachmentCount} />
      {task.estimate !== null && (
        <span className="rounded bg-border px-1.5 text-text-muted tabular-nums">
          {task.estimate}
        </span>
      )}
      <span className="relative order-2 mr-2 ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap text-text-muted tabular-nums">
        {shows("priority") && task.priority !== "none" && <PriorityIcon priority={task.priority} />}
        {context.shownRef(task)}
        {/* Hangs in the padding of the card, so nothing moves when it shows up. */}
        <LikeButton
          task={task}
          className={cn(
            "absolute top-full -right-1.5 h-5",
            task.likes.length === 0 && LIKE_ON_HOVER,
          )}
        />
      </span>
    </div>
  );
}
