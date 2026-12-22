import type { DayOfMonth } from "@devidian/shared";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";

interface MonthDayFieldProps {
  day: DayOfMonth;
  disabled?: boolean;
  onChange: (day: DayOfMonth) => void;
}

const DAYS: { value: DayOfMonth; label: string }[] = [
  ...Array.from({ length: 28 }, (_, index) => ({ value: index + 1, label: String(index + 1) })),
  { value: "last", label: "Last" },
];

export function MonthDayField({ day, disabled, onChange }: MonthDayFieldProps) {
  return (
    <ChoiceMenu label="On day" value={day} choices={DAYS} disabled={disabled} onChange={onChange} />
  );
}
