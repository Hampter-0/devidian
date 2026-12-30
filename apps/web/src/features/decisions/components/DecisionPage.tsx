import { POLL_OPTIONS_MAX, type Person, type Poll } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Scale } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { PersonName } from "../../../components/ui/PersonName.js";
import { AddLine } from "../../../components/ui/polls/AddLine.js";
import { saveDraft } from "../../../components/ui/polls/poll-draft.js";
import { pollRules, voterLabel } from "../../../components/ui/polls/poll-words.js";
import { PollDialog } from "../../../components/ui/polls/PollDialog.js";
import {
  addOption,
  deletePoll,
  reopen,
  updatePoll,
} from "../../../components/ui/polls/polls.api.js";
import { usePollChanges } from "../../../components/ui/polls/use-poll-changes.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { statusOf } from "../decision-status.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { DecideDialog } from "./DecideDialog.js";
import { DecisionMenu } from "./DecisionMenu.js";
import { OptionCard } from "./OptionCard.js";
import { OutcomeCard } from "./OutcomeCard.js";

interface DecisionPageProps {
  projectKey: string;
  decision: Poll;
  people: Person[];
  userId: string;
  onChanged: () => Promise<void>;
  onDeleted: () => Promise<void>;
}

type Open = "edit" | "decide" | "reopen" | "delete";

// One decision, with everything that led to it.
export function DecisionPage(props: DecisionPageProps) {
  const { projectKey, decision, people, userId, onChanged, onDeleted } = props;
  const [open, setOpen] = useState<Open>();
  const { busy, run } = usePollChanges(() => void onChanged());
  const status = statusOf(decision);
  const facts = [voterLabel(decision.voterCount), ...pollRules(decision)];
  function close() {
    setOpen(undefined);
  }

  return (
    <article aria-label={decision.question} className="max-w-4xl space-y-6 px-6 md:px-10">
      <Link
        to="/projects/$key/decisions"
        params={{ key: projectKey }}
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All decisions
      </Link>
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight wrap-anywhere">
            {decision.question}
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-muted">
            <Badge tone={status.tone}>{status.label}</Badge>
            <PersonName person={decision.author} fallback="Someone who left" />
            <span>- {[timeAgo(decision.createdAt), ...facts].join(" - ")}</span>
          </div>
        </div>
        {!decision.outcome && decision.options.length > 0 && (
          <Button
            size="sm"
            onClick={() => {
              setOpen("decide");
            }}
          >
            <Scale />
            Decide
          </Button>
        )}
        <DecisionMenu
          decision={decision}
          onEdit={() => {
            setOpen("edit");
          }}
          onClosed={(closed) => void run(() => updatePoll(decision.id, { closed }))}
          onReopen={() => {
            setOpen("reopen");
          }}
          onDelete={() => {
            setOpen("delete");
          }}
        />
      </header>
      <OutcomeCard
        decision={decision}
        people={people}
        onChange={() => {
          setOpen("decide");
        }}
      />
      {decision.description && <RichText text={decision.description} people={people} />}
      <section aria-label="Options" className="space-y-3">
        <h3 className="text-sm font-semibold">Options</h3>
        <ul className="space-y-3">
          {decision.options.map((option) => (
            <OptionCard
              key={option.id}
              decision={decision}
              option={option}
              userId={userId}
              busy={busy}
              run={run}
            />
          ))}
        </ul>
        {!decision.closed && decision.options.length < POLL_OPTIONS_MAX && (
          <AddLine
            label="Add option"
            disabled={busy}
            onAdd={(text) => run(() => addOption(decision.id, text))}
          />
        )}
      </section>
      {open === "edit" && (
        <PollDialog
          decision
          poll={decision}
          people={people}
          onClose={close}
          onSave={async (draft) => {
            await saveDraft(decision, draft);
            await onChanged();
          }}
        />
      )}
      {open === "decide" && (
        <DecideDialog
          decision={decision}
          people={people}
          onClose={close}
          onDecided={() => void onChanged()}
        />
      )}
      {open === "reopen" && (
        <ConfirmDialog
          title="Open voting again?"
          description="The outcome and the reason for it go. The votes stay."
          button="Open voting"
          onClose={close}
          onConfirm={async () => {
            await reopen(decision.id);
            await onChanged();
          }}
        />
      )}
      {open === "delete" && (
        <ConfirmDialog
          title="Delete this decision?"
          description="It is gone for everyone, with its votes and reasons. You can't undo this."
          button="Delete decision"
          onClose={close}
          onConfirm={async () => {
            await deletePoll(decision.id);
            await onDeleted();
          }}
        />
      )}
    </article>
  );
}
