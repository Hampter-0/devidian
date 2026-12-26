import type { NoteComment, Person } from "@devidian/shared";
import { Avatar } from "../../../../components/ui/Avatar.js";
import { RichText } from "../../../../components/ui/rich-text/RichText.js";
import { timeAgo } from "../../../../lib/time-ago.js";

interface PinPreviewProps {
  comment: NoteComment;
  people: Person[];
}

// What a comment says, while the pointer is on its pin.
export function PinPreview({ comment, people }: PinPreviewProps) {
  const name = comment.author?.name ?? "Someone";
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute top-0 left-full ml-2 flex w-72 gap-2 rounded-xl border border-border bg-panel p-3 text-sm shadow-xl shadow-black/40"
    >
      <Avatar name={name} src={comment.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-1.5">
          <span className="truncate font-bold">{name}</span>
          <time dateTime={comment.createdAt} className="shrink-0 text-xs text-text-muted">
            {timeAgo(comment.createdAt)}
          </time>
        </p>
        <div className="line-clamp-4">
          <RichText text={comment.text} people={people} />
        </div>
      </div>
    </div>
  );
}
