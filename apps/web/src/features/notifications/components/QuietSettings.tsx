import type { QuietHours } from "@devidian/shared";
import { TimeSelect } from "../../../components/ui/TimeSelect.js";
import { cn } from "../../../lib/cn.js";
import { SwitchRow } from "./SwitchRow.js";

interface QuietSettingsProps {
  quiet: QuietHours;
  onChange: (quiet: QuietHours) => void;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function toggled(days: number[], day: number) {
  if (days.includes(day)) {
    return days.filter((other) => other !== day);
  }
  return [...days, day].sort((one, other) => one - other);
}

export function QuietSettings({ quiet, onChange }: QuietSettingsProps) {
  const { hours, from, until, daysOff } = quiet;
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <SwitchRow
          label="Every day between these times"
          checked={hours}
          onChange={(on) => {
            onChange({ ...quiet, hours: on });
          }}
        />
        <div className="flex items-center gap-2 text-sm text-text-muted">
          <TimeSelect
            label="Do not disturb from"
            value={from}
            disabled={!hours}
            onChange={(time) => {
              onChange({ ...quiet, from: time });
            }}
          />
          until
          <TimeSelect
            label="Do not disturb until"
            value={until}
            disabled={!hours}
            onChange={(time) => {
              onChange({ ...quiet, until: time });
            }}
          />
        </div>
      </div>
      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="float-left mb-2 w-full text-sm">Days off</legend>
        <div className="clear-both flex flex-wrap gap-1.5">
          {WEEKDAYS.map((name, day) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-pressed={daysOff.includes(day)}
              onClick={() => {
                onChange({ ...quiet, daysOff: toggled(daysOff, day) });
              }}
              className={cn(
                "h-8 w-12 cursor-pointer rounded-md border border-border text-sm text-text-muted hover:text-text",
                daysOff.includes(day) && "border-obsidian-500 bg-obsidian-500/20 text-text",
              )}
            >
              {name.slice(0, 3)}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
