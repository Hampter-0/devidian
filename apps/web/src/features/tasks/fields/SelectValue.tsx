import type { Field } from "@devidian/shared";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { OptionChip } from "./OptionChip.js";
import { VALUE_TRIGGER } from "./value-styles.js";

interface SelectValueProps {
  field: Field;
  value: string | undefined;
  label: string;
  onChange: (value: string | null) => void;
}

export function SelectValue({ field, value, label, onChange }: SelectValueProps) {
  const picked = field.options.find((option) => option.id === value);
  const items = field.options.map((option) => ({
    label: option.name,
    icon: <span className="size-2.5 rounded-full" style={{ backgroundColor: option.color }} />,
    checked: option.id === value,
    onSelect: () => {
      onChange(option.id);
    },
  }));
  if (picked) {
    items.push({
      label: "Clear",
      icon: <span />,
      checked: false,
      onSelect: () => {
        onChange(null);
      },
    });
  }
  return (
    <DropdownMenu
      items={items}
      trigger={
        <button type="button" aria-label={label} className={VALUE_TRIGGER}>
          {picked && <OptionChip option={picked} />}
        </button>
      }
    />
  );
}
