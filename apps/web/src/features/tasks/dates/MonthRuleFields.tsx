import {
  dayOfMonthOf,
  weekdayOf,
  weekOfMonthOf,
  type Repeat,
  type WeekOfMonth,
} from "@devidian/shared";
import { useId } from "react";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";
import { MonthDayField } from "./MonthDayField.js";
import { RepeatRow } from "./RepeatRow.js";
import { WEEKDAY_NAMES } from "./WeekdayBoxes.js";

type MonthRule = Extract<Repeat, { kind: "monthly" }>;

interface MonthRuleFieldsProps {
  rule: MonthRule;
  dueDate: string;
  onChange: (rule: MonthRule) => void;
}

const WEEKS: { value: WeekOfMonth; label: string }[] = [
  { value: 1, label: "1st" },
  { value: 2, label: "2nd" },
  { value: 3, label: "3rd" },
  { value: 4, label: "4th" },
  { value: "last", label: "Last" },
];
const WEEKDAYS = WEEKDAY_NAMES.map((label, value) => ({ value, label }));

interface RadioProps {
  name: string;
  label: string;
  checked: boolean;
  onPick: () => void;
}

function Radio({ name, label, checked, onPick }: RadioProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onPick}
        className="size-3.5 cursor-pointer accent-obsidian-500"
      />
      {label}
    </label>
  );
}

// Monthly on something like the third Tuesday, or on a day such as the 15th.
export function MonthRuleFields({ rule, dueDate, onChange }: MonthRuleFieldsProps) {
  const name = useId();
  const onDay = "day" in rule;
  const fallback = { week: weekOfMonthOf(dueDate), weekday: weekdayOf(dueDate) };
  const { week, weekday, day } = { ...fallback, day: dayOfMonthOf(dueDate), ...rule };
  return (
    <>
      <RepeatRow
        label={
          <Radio
            name={name}
            label="On the"
            checked={!onDay}
            onPick={() => {
              onChange({ kind: "monthly", week, weekday });
            }}
          />
        }
      >
        <ChoiceMenu
          label="Week"
          value={week}
          choices={WEEKS}
          disabled={onDay}
          onChange={(next) => {
            onChange({ kind: "monthly", week: next, weekday });
          }}
        />
        <ChoiceMenu
          label="Weekday"
          value={weekday}
          choices={WEEKDAYS}
          disabled={onDay}
          onChange={(next) => {
            onChange({ kind: "monthly", week, weekday: next });
          }}
        />
      </RepeatRow>
      <RepeatRow
        label={
          <Radio
            name={name}
            label="On day"
            checked={onDay}
            onPick={() => {
              onChange({ kind: "monthly", day });
            }}
          />
        }
      >
        <MonthDayField
          day={day}
          disabled={!onDay}
          onChange={(next) => {
            onChange({ kind: "monthly", day: next });
          }}
        />
      </RepeatRow>
    </>
  );
}
