import type { NoteComment } from "@devidian/shared";
import { Check } from "lucide-react";
import type { ComponentProps } from "react";
import { Avatar } from "../../../../components/ui/Avatar.js";
import { cn } from "../../../../lib/cn.js";

interface PinProps extends ComponentProps<"button"> {
  label: string;
  // The one it starts with; without one it is still being written.
  comment?: NoteComment;
  replies?: number;
}

// Shows that there is a comment here: a balloon while it is written, and then who wrote it.
export function Pin({ label, comment, replies = 0, className, ...props }: PinProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "nodrag nopan pointer-events-auto relative flex size-8 cursor-pointer touch-none items-center justify-center rounded-full bg-panel shadow-lg ring-2 shadow-black/40 ring-panel select-none data-[state=open]:ring-obsidian-500",
        !comment && "size-7 rounded-bl-none bg-white ring-0",
        className,
      )}
      {...props}
    >
      {comment?.resolved && <Check aria-hidden className="size-4" />}
      {comment && !comment.resolved && (
        <Avatar
          name={comment.author?.name ?? "Someone"}
          src={comment.author?.image}
          className="size-8"
        />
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
