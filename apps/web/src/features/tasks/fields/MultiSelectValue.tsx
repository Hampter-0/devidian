import type { Field } from "@devidian/shared";
import { ChecklistPopover } from "../../../components/ui/ChecklistPopover.js";
import { OptionChip } from "./OptionChip.js";
import { VALUE_TRIGGER } from "./value-styles.js";

interface MultiSelectValueProps {
  field: Field;
  value: string[];
  label: string;
  onChange: (value: string[]) => void;
}

export function MultiSelectValue({ field, value, label, onChange }: MultiSelectValueProps) {
  const options = field.options.map((option) => ({
    value: option.id,
    label: option.name,
    icon: <span className="size-2.5 rounded-full" style={{ backgroundColor: option.color }} />,
  }));
  const picked = field.options.filter((option) => value.includes(option.id));
  return (
    <ChecklistPopover
      label={label}
      options={options}
      picked={value}
      onChange={onChange}
      trigger={
        <button type="button" aria-label={label} className={`${VALUE_TRIGGER} overflow-hidden`}>
          {picked.map((option) => (
            <OptionChip key={option.id} option={option} />
          ))}
        </button>
      }
    />
  );
}
