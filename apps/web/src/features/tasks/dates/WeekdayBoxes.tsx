interface WeekdayBoxesProps {
  days: number[];
  onChange: (days: number[]) => void;
}

export const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function toggled(days: number[], day: number) {
  if (days.includes(day)) {
    return days.filter((other) => other !== day);
  }
  return [...days, day].sort((a, b) => a - b);
}

export function WeekdayBoxes({ days, onChange }: WeekdayBoxesProps) {
  return (
    <fieldset className="pt-1">
      <legend className="mb-1.5 text-xs font-medium">On these days</legend>
      <div className="grid grid-cols-7">
        {WEEKDAY_NAMES.map((name, day) => (
          <label
            key={name}
            className="flex cursor-pointer flex-col items-center gap-1.5 text-xs font-medium"
          >
            <input
              type="checkbox"
              aria-label={name}
              checked={days.includes(day)}
              onChange={() => {
                const next = toggled(days, day);
                // It has to come back on some day.
                if (next.length > 0) {
                  onChange(next);
                }
              }}
              className="size-3.5 cursor-pointer accent-obsidian-500"
            />
            <span aria-hidden>{name[0]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
