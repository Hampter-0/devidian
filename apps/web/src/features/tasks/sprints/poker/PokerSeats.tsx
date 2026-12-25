import { BREAK, type Poker } from "@devidian/shared";
import { Check, Coffee } from "lucide-react";
import { Avatar } from "../../../../components/ui/Avatar.js";
import { cn } from "../../../../lib/cn.js";

function shownState(revealed: boolean, voted: boolean) {
  if (!voted) {
    return "Thinking…";
  }
  if (revealed) {
    return "Picked";
  }
  return "Ready";
}

// Everyone at the table, with their card once the cards are turned.
export function PokerSeats({ poker }: { poker: Poker }) {
  const { seats, revealed } = poker;
  return (
    <ul aria-label="At the table" className="flex flex-wrap justify-center gap-4">
      {seats.map(({ person, voted, card }) => {
        const turned = revealed && card !== null;
        return (
          <li key={person.id} className="flex w-24 flex-col items-center gap-2 text-center">
            <span
              className={cn(
                "flex h-16 w-11 items-center justify-center rounded-lg border border-dashed border-border text-lg font-semibold",
                voted && "border-solid border-obsidian-500 bg-obsidian-500/25",
                turned && "bg-panel-raised",
              )}
            >
              {turned && card === BREAK && <Coffee aria-label="Break" className="size-5" />}
              {turned && card !== BREAK && card}
              {!turned && voted && <Check aria-hidden className="size-5 text-obsidian-300" />}
            </span>
            <span className="flex max-w-full items-center gap-1.5">
              <Avatar
                name={person.name}
                src={person.image}
                size="sm"
                className="size-5 text-[9px]"
              />
              <span className="truncate text-xs">{person.name}</span>
            </span>
            <span className="text-xs text-text-muted">{shownState(revealed, voted)}</span>
          </li>
        );
      })}
    </ul>
  );
}
