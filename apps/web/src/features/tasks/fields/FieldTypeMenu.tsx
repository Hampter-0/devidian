import { FIELD_TYPES, type FieldType } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { Label } from "../../../components/ui/Label.js";
import { FIELD_TYPE_INFO, FieldTypeIcon } from "./field-types.js";

interface FieldTypeMenuProps {
  type: FieldType;
  // A field keeps its type once it exists.
  disabled: boolean;
  onChange: (type: FieldType) => void;
}

export function FieldTypeMenu({ type, disabled, onChange }: FieldTypeMenuProps) {
  const items = FIELD_TYPES.map((item) => ({
    label: FIELD_TYPE_INFO[item].label,
    icon: <FieldTypeIcon type={item} />,
    checked: item === type,
    onSelect: () => {
      onChange(item);
    },
  }));
  return (
    <div className="space-y-2">
      <Label>Field type</Label>
      <DropdownMenu
        items={items}
        trigger={
          <button
            type="button"
            aria-label={`Field type: ${FIELD_TYPE_INFO[type].label}`}
            disabled={disabled}
            className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-panel-raised px-3.5 text-sm hover:border-text-muted/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FieldTypeIcon type={type} className="size-4 text-text-muted" />
            <span className="flex-1 text-left">{FIELD_TYPE_INFO[type].label}</span>
            <ChevronDown className="size-4 text-text-muted" />
          </button>
        }
      />
    </div>
  );
}
