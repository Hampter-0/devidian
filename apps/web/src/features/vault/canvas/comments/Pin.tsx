import type { NoteComment } from "@devidian/shared";
import { Check, MessageCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { Avatar } from "../../../../components/ui/Avatar.js";
import { cn } from "../../../../lib/cn.js";

interface PinProps extends ComponentProps<"button"> {
  label: string;
  // The one it starts with; without one it is still being written.
  comment?: NoteComment;
  replies?: number;
}

// Shows that there is a comment here. Its sharp corner is at the place itself.
export function Pin({ label, comment, replies = 0, className, ...props }: PinProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "nodrag nopan pointer-events-auto relative flex size-9 cursor-pointer items-center justify-center rounded-full rounded-bl-none border-2 border-panel bg-obsidian-500 text-white shadow-lg shadow-black/40 data-[state=open]:ring-2 data-[state=open]:ring-obsidian-300",
        comment?.resolved && "bg-border",
        className,
      )}
      {...props}
    >
      {!comment && <MessageCircle aria-hidden className="size-4" />}
      {comment?.resolved && <Check aria-hidden className="size-4" />}
      {comment && !comment.resolved && (
        <Avatar name={comment.author?.name ?? "Someone"} src={comment.author?.image} size="sm" />
      )}
      {replies > 0 && (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-1.5 min-w-4 rounded-full bg-text px-1 text-[10px]/4 font-semibold text-bg"
        >
          {replies + 1}
        </span>
      )}
    </button>
  );
}
