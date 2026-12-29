import type { Person, Poll } from "@devidian/shared";
import { Trophy } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { chosenOption } from "../decision-status.js";

interface OutcomeCardProps {
  decision: Poll;
  people: Person[];
  onChange: () => void;
}

// What it became, and why.
export function OutcomeCard({ decision, people, onChange }: OutcomeCardProps) {
  const { outcome } = decision;
  if (!outcome) {
    return null;
  }
  return (
    <section
      aria-label="Outcome"
      className="flex gap-3 rounded-xl border border-success/40 bg-success/8 p-5"
    >
      <Trophy aria-hidden className="mt-1 size-5 shrink-0 text-success" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-lg font-semibold wrap-anywhere">{chosenOption(decision)?.text}</p>
        {outcome.reason && (
          <div className="text-sm">
            <RichText text={outcome.reason} people={people} />
          </div>
        )}
        <p className="text-xs text-text-muted">
          {outcome.by?.name ?? "Someone who left"} · {timeAgo(outcome.at)}
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={onChange}>
        Change
      </Button>
    </section>
  );
}
