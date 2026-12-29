import type { Meeting, Occurrence } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { DateField } from "../../../components/ui/DateField.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { placeOf } from "../meeting-times.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { TimeField } from "./TimeField.js";

interface MoveDialogProps {
  meeting: Meeting;
  occurrence: Occurrence;
  onSave: (to: { date: string; time: string }) => Promise<void>;
  onClose: () => void;
}

// Another day or time for only this one.
export function MoveDialog({ meeting, occurrence, onSave, onClose }: MoveDialogProps) {
  const [to, setTo] = useState(() => {
    const { day, time } = placeOf(occurrence.startsAt, meeting.timezone);
    return { date: day, time };
  });
  const { pending, failure, submit } = useSubmit(onClose);
  return (
    <Dialog
      open
      title={`Move ${meeting.title}`}
      description="Only this one moves; the others stay as they are."
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="move-form" disabled={pending}>
          Move
        </Button>
      }
    >
      <form
        id="move-form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(() => onSave(to));
        }}
      >
        <div className="flex gap-4">
          <DateField
            label="Day"
            value={to.date}
            onChange={(date) => {
              setTo({ ...to, date });
            }}
          />
          <TimeField
            value={to.time}
            onChange={(time) => {
              setTo({ ...to, time });
            }}
          />
        </div>
        <p className="text-sm text-text-muted">
          On the clock of {meeting.timezone.replaceAll("_", " ")}.
        </p>
        {failure && <Alert>{failure}</Alert>}
      </form>
    </Dialog>
  );
}
