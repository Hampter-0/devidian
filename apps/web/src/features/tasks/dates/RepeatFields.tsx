import {
  REPEAT_AFTER_MAX,
  REPEAT_EVERY_MAX,
  REPEAT_KINDS,
  type Repeat,
  type RepeatKind,
} from "@devidian/shared";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";
import { repeatOf } from "./date-changes.js";
import { MonthDayField } from "./MonthDayField.js";
import { MonthRuleFields } from "./MonthRuleFields.js";
import { RepeatRow } from "./RepeatRow.js";
import { WeekdayBoxes } from "./WeekdayBoxes.js";

interface RepeatFieldsProps {
  repeat: Repeat;
  dueDate: string;
  onChange: (repeat: Repeat) => void;
}

const KIND_LABELS: Record<RepeatKind, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
  periodically: "Periodically",
  custom: "Custom",
};

const KINDS = REPEAT_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] }));
const UNITS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

function numbers(max: number) {
  return Array.from({ length: max }, (_, index) => {
    return { value: index + 1, label: String(index + 1) };
  });
}

function CustomFields({ repeat, dueDate, onChange }: RepeatFieldsProps) {
  if (repeat.kind !== "custom") {
    return null;
  }
  return (
    <>
      <RepeatRow label="Every">
        <ChoiceMenu
          label="Every"
          value={repeat.every}
          choices={numbers(REPEAT_EVERY_MAX)}
          onChange={(every) => {
            onChange({ ...repeat, every });
          }}
        />
        <ChoiceMenu
          label="Unit"
          value={repeat.unit}
          choices={UNITS}
          onChange={(unit) => {
            const like = { week: "weekly", month: "monthly" }[unit] as RepeatKind;
            const fresh = repeatOf("custom", dueDate, repeatOf(like, dueDate, null));
            onChange({ ...fresh, every: repeat.every } as Repeat);
          }}
        />
      </RepeatRow>
      {repeat.unit === "week" && (
        <WeekdayBoxes
          days={repeat.days}
          onChange={(days) => {
            onChange({ ...repeat, days });
          }}
        />
      )}
      {repeat.unit === "month" && (
        <RepeatRow label="On day">
          <MonthDayField
            day={repeat.day}
            onChange={(day) => {
              onChange({ ...repeat, day });
            }}
          />
        </RepeatRow>
      )}
    </>
  );
}

// How a task comes back once it is completed.
export function RepeatFields({ repeat, dueDate, onChange }: RepeatFieldsProps) {
  return (
    <div className="mt-3 space-y-1 border-t border-border pt-3">
      <RepeatRow label="Repeats">
        <ChoiceMenu
          label="Repeats"
          value={repeat.kind}
          choices={KINDS}
          onChange={(kind) => {
            onChange(repeatOf(kind, dueDate, repeat));
          }}
        />
      </RepeatRow>
      {repeat.kind === "weekly" && (
        <WeekdayBoxes
          days={repeat.days}
          onChange={(days) => {
            onChange({ ...repeat, days });
          }}
        />
      )}
      {repeat.kind === "monthly" && (
        <MonthRuleFields rule={repeat} dueDate={dueDate} onChange={onChange} />
      )}
      {repeat.kind === "periodically" && (
        <RepeatRow label="Days after completion">
          <ChoiceMenu
            label="Days after completion"
            value={repeat.after}
            choices={numbers(REPEAT_AFTER_MAX)}
            onChange={(after) => {
              onChange({ ...repeat, after });
            }}
          />
        </RepeatRow>
      )}
      <CustomFields repeat={repeat} dueDate={dueDate} onChange={onChange} />
    </div>
  );
}
