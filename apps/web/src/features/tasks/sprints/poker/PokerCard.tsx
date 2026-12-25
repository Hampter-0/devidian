import { BREAK } from "@devidian/shared";
import { Coffee } from "lucide-react";
import { cn } from "../../../../lib/cn.js";

interface PokerCardProps {
  card: string;
  picked: boolean;
  onPick: () => void;
}

function nameOf(card: string) {
  if (card === BREAK) {
    return "Take a break";
  }
  if (card === "?") {
    return "Not sure";
  }
  return `Card ${card}`;
}

export function PokerCard({ card, picked, onPick }: PokerCardProps) {
  return (
    <button
      type="button"
      aria-label={nameOf(card)}
      title={nameOf(card)}
      aria-pressed={picked}
      onClick={onPick}
      className={cn(
        "flex h-20 w-14 cursor-pointer items-center justify-center rounded-lg border border-border bg-panel-raised text-lg font-semibold transition-transform hover:-translate-y-1 hover:border-obsidian-500",
        picked && "-translate-y-1 border-obsidian-500 bg-obsidian-500/25",
      )}
    >
      {card === BREAK && <Coffee className="size-5" />}
      {card !== BREAK && card}
    </button>
  );
}
