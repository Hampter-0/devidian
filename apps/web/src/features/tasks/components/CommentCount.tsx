import { MessageCircle } from "lucide-react";

// How many comments a task has; nothing without any.
export function CommentCount({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }
  let label = `${String(count)} comments`;
  if (count === 1) {
    label = "1 comment";
  }
  return (
    <span
      aria-label={label}
      title={label}
      className="flex shrink-0 items-center gap-1 px-1 text-xs text-text-muted tabular-nums"
    >
      {count}
      <MessageCircle className="size-3.5" />
    </span>
  );
}
