import { useId } from "react";
import { Label } from "../../../components/ui/Label.js";

interface TimeFieldProps {
  value: string;
  onChange: (time: string) => void;
}

export function TimeField({ value, onChange }: TimeFieldProps) {
  const id = useId();
  return (
    <div className="w-28 space-y-2">
      <Label htmlFor={id}>Time</Label>
      <input
        id={id}
        type="time"
        required
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="h-11 w-full rounded-lg border border-border bg-panel-raised px-3 text-sm"
      />
    </div>
  );
}
