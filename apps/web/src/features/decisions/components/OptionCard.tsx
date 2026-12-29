import type { Poll, PollOption } from "@devidian/shared";
import { addArgument, removeArgument, votePoll } from "../../../components/ui/polls/polls.api.js";
import { votesAfter } from "../../../components/ui/polls/use-poll-changes.js";
import { VoteButton } from "../../../components/ui/polls/VoteButton.js";
import { Voters } from "../../../components/ui/polls/Voters.js";
import { cn } from "../../../lib/cn.js";
import { Arguments } from "./Arguments.js";

interface OptionCardProps {
  decision: Poll;
  option: PollOption;
  userId: string;
  busy: boolean;
  run: (work: () => Promise<Poll>) => Promise<boolean>;
}

// One of the options, with the votes and what people say about it.
export function OptionCard({ decision, option, userId, busy, run }: OptionCardProps) {
  const chosen = decision.outcome?.optionId === option.id;
  const sides = [true, false].map((pro) => (
    <Arguments
      key={String(pro)}
      pro={pro}
      list={option.arguments.filter((one) => one.pro === pro)}
      userId={userId}
      editable={!decision.closed}
      onAdd={(text) => run(() => addArgument(decision.id, option.id, { pro, text }))}
      onRemove={(id) => void run(() => removeArgument(decision.id, id))}
    />
  ));
  return (
    <li
      aria-label={option.text}
      className={cn(
        "space-y-4 rounded-xl border border-border bg-panel p-4",
        chosen && "border-success/50",
      )}
    >
      <div className="flex items-center gap-3">
        <VoteButton
          poll={decision}
          option={option}
          disabled={busy}
          onVote={() => void run(() => votePoll(decision.id, votesAfter(decision, option.id)))}
        />
        <Voters people={option.voters} />
      </div>
      <div className="grid gap-4 px-1 sm:grid-cols-2">{sides}</div>
    </li>
  );
}
