import type { Person, Poll } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { decide } from "../../../components/ui/polls/polls.api.js";
import { RichTextBox } from "../../../components/ui/rich-text/RichTextBox.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { leadingOption } from "../decision-status.js";

interface DecideDialogProps {
  decision: Poll;
  people: Person[];
  onDecided: (decision: Poll) => void;
  onClose: () => void;
}

// Writes down which option it is going to be, and why.
export function DecideDialog({ decision, people, onDecided, onClose }: DecideDialogProps) {
  const { outcome } = decision;
  const [optionId, setOptionId] = useState(outcome?.optionId ?? leadingOption(decision)?.id);
  const [reason, setReason] = useState(outcome?.reason ?? "");
  const { pending, failure, submit } = useSubmit(onClose);
  let title = "Make the decision";
  if (outcome) {
    title = "Change the decision";
  }
  return (
    <Dialog
      open
      title={title}
      description="Voting ends, and everyone in the project hears what it is."
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="decide-form" disabled={pending || !optionId}>
          Save decision
        </Button>
      }
    >
      <form
        id="decide-form"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (optionId) {
            void submit(async () => {
              onDecided(await decide(decision.id, { optionId, reason }));
            });
          }
        }}
      >
        <fieldset className="space-y-1">
          <legend className="mb-2 text-sm font-medium">What is it going to be?</legend>
          {decision.options.map(({ id, text, votes }) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-obsidian-500 has-checked:bg-obsidian-500/10"
            >
              <input
                type="radio"
                name="option"
                checked={id === optionId}
                onChange={() => {
                  setOptionId(id);
                }}
                className="size-4 cursor-pointer accent-obsidian-500"
              />
              <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
              <span aria-hidden className="text-xs text-text-muted tabular-nums">
                {votes}
              </span>
            </label>
          ))}
        </fieldset>
        <RichTextBox
          label="Why"
          placeholder="So everyone can still find the reason in a year"
          initial={reason}
          people={people}
          onText={setReason}
        />
        {failure && <Alert>{failure}</Alert>}
      </form>
    </Dialog>
  );
}
