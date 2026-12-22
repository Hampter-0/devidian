import type { Story } from "@devidian/shared";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import type { Stories } from "../use-stories.js";

interface ReactionButtonProps {
  story: Story;
  emoji: string;
  stories: Stories;
  className?: string;
  children?: ReactNode;
}

// Answers a comment with an emoji, or takes that back; lit when you did.
export function ReactionButton(props: ReactionButtonProps) {
  const { story, emoji, stories, className, children } = props;
  const { userId } = useTaskListContext();
  const by = story.reactions.find((reaction) => reaction.emoji === emoji)?.userIds ?? [];
  const mine = by.includes(userId);
  const names = stories.people.filter(({ id }) => by.includes(id)).map(({ name }) => name);
  return (
    <button
      type="button"
      aria-label={`React with ${emoji}`}
      aria-pressed={mine}
      title={names.join(", ")}
      onClick={() => void stories.react(story, emoji, !mine)}
      className={cn(
        "flex h-7 min-w-7 cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent text-sm hover:bg-border/70",
        className,
        mine && "border-obsidian-500 bg-obsidian-500/20 text-obsidian-300 hover:bg-obsidian-500/30",
      )}
    >
      {emoji}
      {children}
    </button>
  );
}
