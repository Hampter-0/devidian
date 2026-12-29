import { isSameMoment, REMINDERS_MAX, type ReminderMoment } from "@devidian/shared";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { inOrder, reminderLabel } from "../../lib/reminder-label.js";
import { Button } from "./Button.js";
import { ChannelToggles } from "./ChannelToggles.js";
import { DropdownMenu } from "./DropdownMenu.js";
import { ReminderMomentForm, type NewMoment } from "./ReminderMomentForm.js";

interface ReminderMomentsProps {
  moments: ReminderMoment[];
  mail: boolean;
  onChange: (moments: ReminderMoment[]) => void;
}

const COMMON: NewMoment[] = [
  { amount: 1, unit: "weeks", after: false },
  { amount: 3, unit: "days", after: false },
  { amount: 1, unit: "days", after: false },
  { amount: 0, unit: "days", after: false },
  { amount: 1, unit: "hours", after: false },
  { amount: 0, unit: "hours", after: false },
  { amount: 1, unit: "days", after: true },
];

// The moments to be reminded at, each with where the reminder comes.
export function ReminderMoments({ moments, mail, onChange }: ReminderMomentsProps) {
  const [custom, setCustom] = useState(false);
  const taken = (moment: NewMoment) => moments.some((other) => isSameMoment(moment, other));

  function add(moment: NewMoment) {
    setCustom(false);
    if (!taken(moment)) {
      onChange(inOrder([...moments, { ...moment, app: true, email: true, push: true }]));
    }
  }

  function without(moment: ReminderMoment) {
    return moments.filter((other) => !isSameMoment(other, moment));
  }

  return (
    <div>
      {moments.length === 0 && <p className="py-1.5 text-sm text-text-muted">No reminders.</p>}
      <ul aria-label="Reminders">
        {inOrder(moments).map((moment) => {
          const label = reminderLabel(moment);
          return (
            <li key={label} className="flex items-center gap-2 py-1">
              <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
              <ChannelToggles
                label={label}
                channels={moment}
                mail={mail}
                onChange={(channels) => {
                  onChange(inOrder([...without(moment), { ...moment, ...channels }]));
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Remove ${label}`}
                onClick={() => {
                  onChange(without(moment));
                }}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ul>
      {custom && (
        <ReminderMomentForm
          isTaken={taken}
          onAdd={add}
          onCancel={() => {
            setCustom(false);
          }}
        />
      )}
      {!custom && moments.length < REMINDERS_MAX && (
        <DropdownMenu
          modal={false}
          trigger={
            <Button variant="ghost" size="sm" className="mt-1 -ml-2">
              <Plus />
              Add a moment
            </Button>
          }
          items={[
            ...COMMON.filter((moment) => !taken(moment)).map((moment) => ({
              label: reminderLabel(moment),
              onSelect: () => {
                add(moment);
              },
            })),
            {
              label: "Custom…",
              separated: true,
              onSelect: () => {
                setCustom(true);
              },
            },
          ]}
        />
      )}
    </div>
  );
}
