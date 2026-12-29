import { POLL_OPTIONS_MAX, type Poll } from "@devidian/shared";
import { ChartBarBig, Lock, LockOpen, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { Button } from "../Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../DropdownMenu.js";
import { AddLine } from "./AddLine.js";
import { saveDraft } from "./poll-draft.js";
import { PollDialog } from "./PollDialog.js";
import { pollRules, voterLabel } from "./poll-words.js";
import { addOption, updatePoll, votePoll } from "./polls.api.js";
import { usePollChanges, votesAfter } from "./use-poll-changes.js";
import { VoteButton } from "./VoteButton.js";
import { Voters } from "./Voters.js";

interface PollCardProps {
  poll: Poll;
  className?: string;
  onChanged: (poll: Poll) => void;
  // Takes it out of the text it is in.
  onRemove?: () => void;
}

// A poll to vote in, right where it was asked.
export function PollCard({ poll, className, onChanged, onRemove }: PollCardProps) {
  const { busy, run } = usePollChanges(onChanged);
  const [editing, setEditing] = useState(false);
  // Room next to all of them, so the options stay as wide as each other.
  const named = poll.options.some(({ voters }) => voters.length > 0);
  const mayAdd = !poll.closed && (poll.open || poll.mayEdit);

  const items: DropdownMenuItem[] = [];
  if (poll.mayEdit) {
    items.push({
      label: "Edit poll",
      icon: <Pencil />,
      onSelect: () => {
        setEditing(true);
      },
    });
  }
  if (poll.mayEdit && !poll.closed) {
    items.push({
      label: "End voting",
      icon: <Lock />,
      onSelect: () => void run(() => updatePoll(poll.id, { closed: true })),
    });
  }
  if (poll.mayEdit && poll.closed) {
    items.push({
      label: "Open voting again",
      icon: <LockOpen />,
      onSelect: () => void run(() => updatePoll(poll.id, { closed: false })),
    });
  }
  if (onRemove) {
    items.push({
      label: "Remove from this note",
      icon: <Trash2 />,
      danger: true,
      separated: items.length > 0,
      onSelect: onRemove,
    });
  }

  return (
    <section
      aria-label={`Poll: ${poll.question}`}
      className={cn(
        "@container w-full max-w-lg rounded-xl border border-border bg-panel p-4",
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <ChartBarBig aria-hidden className="mt-0.5 size-4 shrink-0 text-obsidian-300" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold wrap-anywhere">{poll.question}</p>
          <p className="text-xs/5 text-text-muted">{["Poll", ...pollRules(poll)].join(" · ")}</p>
        </div>
        {items.length > 0 && (
          <DropdownMenu
            align="end"
            items={items}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="-mt-1 -mr-1.5 size-7"
                aria-label={`Actions for the poll ${poll.question}`}
              >
                <MoreHorizontal />
              </Button>
            }
          />
        )}
      </div>
      <div role="group" aria-label="Options" className="space-y-2 pt-3">
        {poll.options.map((option) => (
          <div key={option.id} className="flex flex-col gap-1.5 @sm:flex-row @sm:items-center">
            <VoteButton
              poll={poll}
              option={option}
              disabled={busy}
              onVote={() => void run(() => votePoll(poll.id, votesAfter(poll, option.id)))}
            />
            {named && (
              <span className="flex pl-1 @sm:w-14 @sm:shrink-0">
                <Voters people={option.voters} />
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 pt-2">
        <p className="text-xs text-text-muted">{voterLabel(poll.voterCount)}</p>
        {mayAdd && poll.options.length < POLL_OPTIONS_MAX && (
          <AddLine
            label="Add option"
            disabled={busy}
            onAdd={(text) => run(() => addOption(poll.id, text))}
          />
        )}
      </div>
      {editing && (
        <PollDialog
          poll={poll}
          onSave={async (draft) => {
            onChanged(await saveDraft(poll, draft));
          }}
          onClose={() => {
            setEditing(false);
          }}
        />
      )}
    </section>
  );
}
