interface TimeSelectProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (time: string) => void;
}

const TIMES = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  return `${hours}:${["00", "30"][index % 2] ?? "00"}`;
});

export function TimeSelect({ label, value, disabled, onChange }: TimeSelectProps) {
  const times = [...new Set([...TIMES, value])].sort();
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      className="h-9 cursor-pointer rounded-md border border-border bg-panel-raised px-2 text-sm text-text focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      {times.map((time) => (
        <option key={time}>{time}</option>
      ))}
    </select>
  );
}
