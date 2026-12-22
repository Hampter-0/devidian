import type { Task } from "@devidian/shared";
import { ThumbsUp } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";

function likeLabel(liked: boolean) {
  if (liked) {
    return "Remove like";
  }
  return "Like";
}

export function LikeButton({ task, className }: { task: Task; className?: string }) {
  const { userId, actions } = useTaskListContext();
  const liked = task.likes.includes(userId);
  return (
    <button
      type="button"
      aria-label={likeLabel(liked)}
      aria-pressed={liked}
      title={likeLabel(liked)}
      onClick={() => void actions.toggleLike(task)}
      className={cn(
        "flex min-w-7 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs text-text-muted tabular-nums hover:bg-border/70 hover:text-text",
        liked && "text-obsidian-400 hover:text-obsidian-400",
        className,
      )}
    >
      {task.likes.length > 0 && task.likes.length}
      <ThumbsUp className={cn("size-4", liked && "fill-current")} />
    </button>
  );
}
