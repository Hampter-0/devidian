import { describeRepeat, REPEAT_EVERY_MAX, type Repeat } from "@devidian/shared";
import { Select } from "../../../components/ui/Select.js";
import { cn } from "../../../lib/cn.js";
import { choiceOf, toCustom, usualRepeats, withUnit } from "../repeat-choices.js";

interface RepeatFieldProps {
  repeat: Repeat | null;
  // The first day, which most rules go by.
  day: string;
  onChange: (repeat: Repeat | null) => void;
}

const DAYS = [
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
  ["S", "Sunday"],
] as const;

function toggled(days: number[], day: number) {
  if (!days.includes(day)) {
    return [...days, day].sort((a, b) => a - b);
  }
  // It has to be on some day.
  if (days.length === 1) {
    return days;
  }
  return days.filter((other) => other !== day);
}

export function RepeatField({ repeat, day, onChange }: RepeatFieldProps) {
  const usual = usualRepeats(day);
  const choice = choiceOf(repeat, day);
  return (
    <div className="space-y-3">
      <Select
        label="Repeats"
        value={choice}
        options={[
          { value: "never", label: "Doesn't repeat" },
          ...usual.map((one, index) => ({ value: String(index), label: describeRepeat(one) })),
          { value: "custom", label: "Something else…" },
        ]}
        onChange={(event) => {
          const { value } = event.target;
          if (value === "never") {
            onChange(null);
            return;
          }
          if (value === "custom") {
            onChange(toCustom(repeat, day));
            return;
          }
          onChange(usual[Number(value)] ?? null);
        }}
      />
      {choice === "custom" && repeat?.kind === "custom" && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            Every
            <input
              type="number"
              aria-label={`Number of ${repeat.unit}s`}
              min={1}
              max={REPEAT_EVERY_MAX}
              value={repeat.every}
              onChange={(event) => {
                const every = Math.min(REPEAT_EVERY_MAX, Math.max(1, Number(event.target.value)));
                onChange({ ...repeat, every });
              }}
              className="h-9 w-16 rounded-md border border-border bg-panel-raised px-2"
            />
          </label>
          <select
            aria-label="Weeks or months"
            value={repeat.unit}
            onChange={(event) => {
              onChange(withUnit(repeat.every, event.target.value, day));
            }}
            className="h-9 cursor-pointer rounded-md border border-border bg-panel-raised px-2"
          >
            <option value="week">weeks</option>
            <option value="month">months</option>
          </select>
          {repeat.unit === "month" && describeRepeat(repeat).replace(/^.* on /, "on ")}
          {repeat.unit === "week" && (
            <div role="group" aria-label="Days" className="flex gap-1">
              {DAYS.map(([letter, name], index) => {
                const on = repeat.days.includes(index);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    aria-pressed={on}
                    onClick={() => {
                      onChange({ ...repeat, days: toggled(repeat.days, index) });
                    }}
                    className={cn(
                      "size-9 cursor-pointer rounded-full border border-border text-xs font-medium hover:border-obsidian-500",
                      on && "border-obsidian-500 bg-obsidian-500 text-on-accent",
                    )}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
