import type { Poll, PollOption } from "@devidian/shared";
import { Check, Trophy } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface VoteButtonProps {
  poll: Poll;
  option: PollOption;
  disabled: boolean;
  onVote: () => void;
}

function roleFor(multiple: boolean) {
  if (multiple) {
    return "checkbox";
  }
  return "radio";
}

// An option to click on, with how much of the votes it has behind it.
export function VoteButton({ poll, option, disabled, onVote }: VoteButtonProps) {
  const chosen = poll.mine.includes(option.id);
  const share = Math.round((option.votes / Math.max(poll.voterCount, 1)) * 100);
  const wins = poll.outcome?.optionId === option.id;
  return (
    <button
      type="button"
      role={roleFor(poll.multiple)}
      aria-checked={chosen}
      aria-label={option.text}
      disabled={disabled || poll.closed}
      onClick={onVote}
      className={cn(
        "relative flex min-h-10 w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-lg border border-border px-3 py-2 text-left text-sm not-disabled:hover:border-text-muted/50 disabled:cursor-default",
        chosen && "border-obsidian-500 not-disabled:hover:border-obsidian-500",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 bg-white/6 transition-[width]",
          chosen && "bg-obsidian-500/20",
        )}
        style={{ width: `${String(share)}%` }}
      />
      <span
        aria-hidden
        className={cn(
          "relative flex size-4 shrink-0 items-center justify-center rounded-full border border-text-muted/60 text-on-accent",
          poll.multiple && "rounded",
          chosen && "border-obsidian-500 bg-obsidian-500",
        )}
      >
        {chosen && <Check className="size-3" />}
      </span>
      <span className="relative min-w-0 flex-1 wrap-anywhere">{option.text}</span>
      {wins && <Trophy aria-label="Chosen" className="relative size-4 shrink-0 text-success" />}
      <span className="relative shrink-0 text-xs text-text-muted tabular-nums">
        {option.votes} · {share}%
      </span>
    </button>
  );
}
