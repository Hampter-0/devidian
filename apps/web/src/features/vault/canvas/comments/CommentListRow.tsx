import type { Person } from "@devidian/shared";
import { Avatar } from "../../../../components/ui/Avatar.js";
import { RichText } from "../../../../components/ui/rich-text/RichText.js";
import { cn } from "../../../../lib/cn.js";
import { timeAgo } from "../../../../lib/time-ago.js";
import type { CommentThread } from "./threads.js";

function answers(count: number) {
  if (count === 1) {
    return "1 reply";
  }
  return `${String(count)} replies`;
}

interface CommentListRowProps {
  thread: CommentThread;
  people: Person[];
  open: boolean;
  onPick: () => void;
}

export function CommentListRow({ thread, people, open, onPick }: CommentListRowProps) {
  const { first, replies } = thread;
  const name = first.author?.name ?? "Someone";
  return (
    <li
      className={cn(
        "relative flex gap-2 rounded-md p-2 text-sm hover:bg-panel-raised",
        open && "bg-panel-raised",
      )}
    >
      <Avatar name={name} src={first.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-1.5">
          <span className="truncate font-medium">{name}</span>
          <time dateTime={first.createdAt} className="shrink-0 text-xs text-text-muted">
            {timeAgo(first.createdAt)}
          </time>
        </p>
        <div className="line-clamp-3">
          <RichText text={first.text} people={people} />
        </div>
        {replies.length > 0 && <p className="text-xs text-text-muted">{answers(replies.length)}</p>}
      </div>
      <button
        type="button"
        aria-label={`Go to the comment of ${name}`}
        className="absolute inset-0 cursor-pointer rounded-md"
        onClick={onPick}
      />
    </li>
  );
}
