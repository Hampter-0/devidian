import { POLL_QUESTION_MAX, type Person, type Poll } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../Alert.js";
import { Button } from "../Button.js";
import { DateField } from "../DateField.js";
import { Dialog } from "../Dialog.js";
import { FormField } from "../FormField.js";
import { RichTextBox } from "../rich-text/RichTextBox.js";
import { useSubmit } from "../use-submit.js";
import { OptionsField } from "./OptionsField.js";
import { draftOf, filledOptions, firstClosing, type PollDraft } from "./poll-draft.js";
import { SwitchRow } from "./SwitchRow.js";

interface PollDialogProps {
  // Missing for a new one.
  poll?: Poll;
  // A decision has room for what it is about, and can start without options.
  decision?: boolean;
  people?: Person[];
  onSave: (draft: PollDraft) => Promise<void>;
  onClose: () => void;
}

const POLL = { name: "poll", example: "Where do we have lunch?" };
const DECISION = { name: "decision", example: "Which database do we use?" };

function wordsFor(isNew: boolean, decision: boolean) {
  let { name, example } = POLL;
  if (decision) {
    ({ name, example } = DECISION);
  }
  if (isNew) {
    return { title: `New ${name}`, button: `Add ${name}`, example };
  }
  return { title: `Edit ${name}`, button: "Save", example };
}

function problemIn(draft: PollDraft, decision: boolean) {
  const names = filledOptions(draft).map(({ text }) => text.toLowerCase());
  if (new Set(names).size < names.length) {
    return "Two options are the same.";
  }
  if (!decision && !draft.open && names.length < 2) {
    return "Give at least two options, or let others add them.";
  }
  return undefined;
}

export function PollDialog(props: PollDialogProps) {
  const { poll, decision = false, people = [], onSave, onClose } = props;
  const [draft, setDraft] = useState(() => draftOf(poll));
  const { pending, failure, submit } = useSubmit(onClose);
  const words = wordsFor(!poll, decision);
  const { closing } = draft;
  const [touched, setTouched] = useState(false);
  let problem: string | undefined;
  if (!poll?.closed) {
    problem = problemIn(draft, decision);
  }

  function change(changes: Partial<PollDraft>) {
    setDraft((before) => ({ ...before, ...changes }));
  }

  return (
    <Dialog
      open
      title={words.title}
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="poll-form" disabled={pending || !draft.question.trim()}>
          {words.button}
        </Button>
      }
    >
      <form
        id="poll-form"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          // It can sit in the form of a message, which isn't sent with it.
          event.stopPropagation();
          setTouched(true);
          if (!problem) {
            void submit(() => onSave(draft));
          }
        }}
      >
        <FormField
          label="Question"
          autoFocus
          placeholder={words.example}
          maxLength={POLL_QUESTION_MAX}
          value={draft.question}
          onChange={(event) => {
            change({ question: event.target.value });
          }}
        />
        {decision && (
          <RichTextBox
            label="Context"
            placeholder="What is this about, and what matters?"
            initial={draft.description}
            people={people}
            onText={(description) => {
              change({ description });
            }}
          />
        )}
        {!poll?.closed && (
          <OptionsField
            options={draft.options}
            onChange={(options) => {
              change({ options });
            }}
          />
        )}
        <div className="space-y-3">
          {!poll && (
            <>
              <SwitchRow
                label="Pick more than one"
                checked={draft.multiple}
                onChange={(multiple) => {
                  change({ multiple });
                }}
              />
              <SwitchRow
                label="Hide who voted for what"
                checked={draft.anonymous}
                onChange={(anonymous) => {
                  change({ anonymous });
                }}
              />
            </>
          )}
          {!poll && !decision && (
            <SwitchRow
              label="Others can add options"
              checked={draft.open}
              onChange={(open) => {
                change({ open });
              }}
            />
          )}
          <SwitchRow
            label="End voting at a set time"
            checked={closing !== null}
            onChange={(ends) => {
              change({ closing: null });
              if (ends) {
                change({ closing: firstClosing() });
              }
            }}
          />
          {closing && (
            <div className="flex gap-4">
              <DateField
                label="Last day"
                value={closing.day}
                onChange={(day) => {
                  change({ closing: { ...closing, day } });
                }}
              />
              <FormField
                label="Time"
                type="time"
                required
                value={closing.time}
                onChange={(event) => {
                  change({ closing: { ...closing, time: event.target.value } });
                }}
              />
            </div>
          )}
        </div>
        {touched && problem && <Alert>{problem}</Alert>}
        {failure && <Alert>{failure}</Alert>}
      </form>
    </Dialog>
  );
}
