import { ESTIMATE_POINTS, type Poker } from "@devidian/shared";
import { Button } from "../../../../components/ui/Button.js";
import { estimateLabel } from "../../priority-labels.js";
import { resultOf } from "./poker-result.js";

interface PokerOutcomeProps {
  poker: Poker;
  onSave: (points: number) => void;
  onAgain: () => void;
}

function summaryOf(poker: Poker) {
  const result = resultOf(poker);
  if (!result) {
    return "Nobody gave points. Talk about it and vote again, or pick an estimate.";
  }
  if (result.agreed) {
    return `Everyone says ${estimateLabel(result.lowest)}.`;
  }
  const average = result.average.toFixed(1).replace(".0", "");
  return `From ${String(result.lowest)} to ${String(result.highest)}, on average ${average}. Let the lowest and the highest explain why.`;
}

// After the cards are turned: what they say, and the estimate the task gets.
export function PokerOutcome({ poker, onSave, onAgain }: PokerOutcomeProps) {
  const suggested = resultOf(poker)?.suggested;
  return (
    <section aria-label="Result" className="space-y-4 text-center">
      <p role="status" className="text-sm">
        {summaryOf(poker)}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span className="mr-1 text-sm text-text-muted">Save as</span>
        {[0, ...ESTIMATE_POINTS].map((points) => {
          let variant: "primary" | "secondary" = "secondary";
          if (points === suggested) {
            variant = "primary";
          }
          return (
            <Button
              key={points}
              size="sm"
              variant={variant}
              aria-label={`Save as ${estimateLabel(points)}`}
              onClick={() => {
                onSave(points);
              }}
            >
              {points}
            </Button>
          );
        })}
      </div>
      <Button variant="ghost" size="sm" onClick={onAgain}>
        Vote again
      </Button>
    </section>
  );
}
