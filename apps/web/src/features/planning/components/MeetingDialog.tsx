import type { Meeting, Person, SaveMeetingInput, Team } from "@devidian/shared";
import { useId, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { DateField } from "../../../components/ui/DateField.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Label } from "../../../components/ui/Label.js";
import { Select } from "../../../components/ui/Select.js";
import { addDays, todayIsoDate } from "../../../lib/iso-date.js";
import { lengthLabel } from "../meeting-times.js";
import { movedAlong } from "../repeat-choices.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { InviteesField } from "./InviteesField.js";
import { RepeatField } from "./RepeatField.js";
import { TimeField } from "./TimeField.js";

const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240, 480];

interface MeetingDialogProps {
  // Missing for a new one.
  meeting?: Meeting;
  people: Person[];
  teams: Team[];
  timezone: string;
  onSave: (input: SaveMeetingInput) => Promise<void>;
  onClose: () => void;
}

function startOf(meeting: Meeting | undefined, timezone: string): SaveMeetingInput {
  if (meeting) {
    const { id: _id, people: _people, ...input } = meeting;
    return input;
  }
  return {
    title: "",
    description: "",
    location: "",
    startDate: todayIsoDate(),
    startTime: "10:00",
    minutes: 30,
    timezone,
    repeat: null,
    untilDate: null,
    everyone: true,
    personIds: [],
    teamIds: [],
  };
}

function wordsFor(meeting: Meeting | undefined) {
  if (meeting) {
    return { title: "Edit meeting", button: "Save" };
  }
  return { title: "New meeting", button: "Plan meeting" };
}

export function MeetingDialog(props: MeetingDialogProps) {
  const { meeting, people, teams, timezone, onSave, onClose } = props;
  const [input, setInput] = useState(() => startOf(meeting, timezone));
  const { pending, failure, submit } = useSubmit(onClose);
  const descriptionId = useId();
  const words = wordsFor(meeting);
  const nobody = !input.everyone && input.personIds.length + input.teamIds.length === 0;
  const lengths = [...new Set([...LENGTHS, input.minutes])].sort((a, b) => a - b);

  function change(changes: Partial<SaveMeetingInput>) {
    setInput({ ...input, ...changes });
  }

  return (
    <Dialog
      open
      title={words.title}
      onOpenChange={onClose}
      footer={
        <Button
          type="submit"
          form="meeting-form"
          disabled={pending || nobody || !input.title.trim()}
        >
          {words.button}
        </Button>
      }
    >
      <form
        id="meeting-form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(() => onSave(input));
        }}
      >
        <FormField
          label="Name"
          autoFocus
          placeholder="Standup"
          maxLength={200}
          value={input.title}
          onChange={(event) => {
            change({ title: event.target.value });
          }}
        />
        <div className="flex flex-wrap gap-4">
          <DateField
            label="First day"
            value={input.startDate}
            onChange={(startDate) => {
              change({
                startDate,
                repeat: movedAlong(input.repeat, input.startDate, startDate),
              });
            }}
          />
          <TimeField
            value={input.startTime}
            onChange={(startTime) => {
              change({ startTime });
            }}
          />
          <div className="w-32">
            <Select
              label="Length"
              value={String(input.minutes)}
              options={lengths.map((minutes) => ({
                value: String(minutes),
                label: lengthLabel(minutes),
              }))}
              onChange={(event) => {
                change({ minutes: Number(event.target.value) });
              }}
            />
          </div>
        </div>
        {input.timezone !== timezone && (
          <p className="text-sm text-text-muted">
            The time is on the clock of {input.timezone.replaceAll("_", " ")}.
          </p>
        )}
        <RepeatField
          repeat={input.repeat}
          day={input.startDate}
          onChange={(repeat) => {
            change({ repeat });
          }}
        />
        {input.repeat && (
          <div className="flex flex-wrap items-end gap-3">
            {input.untilDate && (
              <DateField
                label="Last day"
                value={input.untilDate}
                from={input.startDate}
                onChange={(untilDate) => {
                  change({ untilDate });
                }}
              />
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (input.untilDate) {
                  change({ untilDate: null });
                  return;
                }
                change({ untilDate: addDays(input.startDate, 90) });
              }}
            >
              {input.untilDate && "Goes on"}
              {!input.untilDate && "Set a last day"}
            </Button>
          </div>
        )}
        <InviteesField value={input} people={people} teams={teams} onChange={change} />
        <FormField
          label="Where"
          placeholder="A room or a link to call in"
          maxLength={500}
          value={input.location}
          onChange={(event) => {
            change({ location: event.target.value });
          }}
        />
        <div className="space-y-2">
          <Label htmlFor={descriptionId}>What it is about</Label>
          <textarea
            id={descriptionId}
            rows={3}
            maxLength={5000}
            value={input.description}
            onChange={(event) => {
              change({ description: event.target.value });
            }}
            className="w-full rounded-lg border border-border bg-panel-raised px-3.5 py-2.5 text-sm"
          />
        </div>
        {failure && <Alert>{failure}</Alert>}
      </form>
    </Dialog>
  );
}
