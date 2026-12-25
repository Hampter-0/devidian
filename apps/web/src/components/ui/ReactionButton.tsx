import type { Person } from "@devidian/shared";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export interface Reaction {
  emoji: string;
  userIds: string[];
}

interface ReactionButtonProps {
  emoji: string;
  reactions: Reaction[];
  userId: string;
  people: Person[];
  onReact: (emoji: string, on: boolean) => void;
  className?: string;
  children?: ReactNode;
}

// Answers something with an emoji, or takes that back; lit when you did.
export function ReactionButton(props: ReactionButtonProps) {
  const { emoji, reactions, userId, people, onReact, className, children } = props;
  const by = reactions.find((reaction) => reaction.emoji === emoji)?.userIds ?? [];
  const mine = by.includes(userId);
  const names = people.filter(({ id }) => by.includes(id)).map(({ name }) => name);
  return (
    <button
      type="button"
      aria-label={`React with ${emoji}`}
      aria-pressed={mine}
      title={names.join(", ")}
      onClick={() => {
        onReact(emoji, !mine);
      }}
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
