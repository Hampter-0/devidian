import { AddReaction } from "./AddReaction.js";
import { ReactionButton, type Reaction } from "./ReactionButton.js";
import type { Person } from "@devidian/shared";

interface ReactionBarProps {
  reactions: Reaction[];
  userId: string;
  people: Person[];
  onReact: (emoji: string, on: boolean) => void;
}

// The emoji people answered with, under a comment or message.
export function ReactionBar({ reactions, userId, people, onReact }: ReactionBarProps) {
  if (reactions.length === 0) {
    return null;
  }
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {reactions.map(({ emoji, userIds }) => (
        <ReactionButton
          key={emoji}
          emoji={emoji}
          reactions={reactions}
          userId={userId}
          people={people}
          onReact={onReact}
          className="border-border px-1.5"
        >
          <span className="text-xs tabular-nums">{userIds.length}</span>
        </ReactionButton>
      ))}
      <AddReaction onReact={onReact} />
    </div>
  );
}
