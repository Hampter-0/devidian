import type { Poll } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Badge } from "../../../components/ui/Badge.js";
import { voterLabel } from "../../../components/ui/polls/poll-words.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { chosenOption, statusOf } from "../decision-status.js";

interface DecisionRowProps {
  projectKey: string;
  decision: Poll;
}

function summaryOf(decision: Poll) {
  const chosen = chosenOption(decision);
  if (chosen) {
    return chosen.text;
  }
  if (decision.options.length === 0) {
    return "No options yet";
  }
  return decision.options.map(({ text }) => text).join(" · ");
}

export function DecisionRow({ projectKey, decision }: DecisionRowProps) {
  const status = statusOf(decision);
  const { author, createdAt, closed, mine, options } = decision;
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-panel px-5 py-4 hover:border-text-muted/40">
      <div className="min-w-60 flex-1">
        <Link
          to="/projects/$key/decisions"
          params={{ key: projectKey }}
          search={{ decision: decision.id }}
          className="font-medium wrap-anywhere after:absolute after:inset-0"
        >
          {decision.question}
        </Link>
        <p className="line-clamp-2 text-sm text-text-muted">{summaryOf(decision)}</p>
        <p className="pt-1 text-xs text-text-muted">
          {author?.name ?? "Someone who left"} · {timeAgo(createdAt)} ·{" "}
          {voterLabel(decision.voterCount)}
        </p>
      </div>
      {!closed && mine.length === 0 && options.length > 0 && (
        <Badge tone="warning">Your vote</Badge>
      )}
      <Badge tone={status.tone}>{status.label}</Badge>
    </li>
  );
}
