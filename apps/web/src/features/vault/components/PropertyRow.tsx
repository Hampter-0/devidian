import { propertyNameSchema, PROPERTY_TYPES, withType, type NoteProperty } from "@devidian/shared";
import { Pencil, Shapes, Trash2 } from "lucide-react";
import { useState } from "react";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { propertyText } from "../property-text.js";
import { TYPE_ICONS, TYPE_LABELS } from "../property-types.js";
import { PropertyValue } from "./PropertyValue.js";

interface PropertyRowProps {
  property: NoteProperty;
  editable: boolean;
  // The names that are taken, in lower case.
  taken: string[];
  onChange: (property: NoteProperty) => void;
  onRemove: () => void;
}

const NAME = "flex h-8 w-32 shrink-0 items-center gap-2 text-sm text-text-muted sm:w-40";

export function PropertyRow(props: PropertyRowProps) {
  const { property, editable, taken, onChange, onRemove } = props;
  const [renaming, setRenaming] = useState(false);
  const { name, type } = property;
  const Icon = TYPE_ICONS[type];

  function rename(next: string) {
    setRenaming(false);
    const parsed = propertyNameSchema.safeParse(next);
    const isTaken = taken.includes(next.trim().toLowerCase());
    const isSame = next.trim().toLowerCase() === name.toLowerCase();
    if (property.type !== "tags" && parsed.success && (isSame || !isTaken)) {
      onChange({ ...property, name: parsed.data });
    }
  }

  if (!editable) {
    return (
      <li className="flex min-h-8 items-start gap-3">
        <span className={NAME}>
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{name}</span>
        </span>
        <span className="min-w-0 flex-1 py-1.5 text-sm break-words">
          {propertyText(property) || "Empty"}
        </span>
      </li>
    );
  }

  const items: DropdownMenuItem[] = [];
  if (type !== "tags") {
    items.push(
      {
        label: "Rename",
        icon: <Pencil />,
        onSelect: () => {
          setRenaming(true);
        },
      },
      {
        label: "Type",
        icon: <Shapes />,
        items: PROPERTY_TYPES.map((option) => ({
          label: TYPE_LABELS[option],
          checked: option === type,
          onSelect: () => {
            onChange(withType(property, option));
          },
        })),
      },
    );
  }
  items.push({ label: "Remove", icon: <Trash2 />, danger: true, onSelect: onRemove });

  return (
    <li className="flex min-h-8 items-start gap-3">
      {renaming && (
        <input
          autoFocus
          aria-label={`Name of ${name}`}
          defaultValue={name}
          maxLength={60}
          onBlur={(event) => {
            rename(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              setRenaming(false);
            }
          }}
          className="h-8 w-32 shrink-0 rounded border border-obsidian-500 bg-transparent px-1.5 text-sm outline-none sm:w-40"
        />
      )}
      {!renaming && (
        <DropdownMenu
          items={items}
          trigger={
            <button
              type="button"
              aria-label={`Property ${name}`}
              className={`${NAME} cursor-pointer rounded hover:text-text`}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{name}</span>
            </button>
          }
        />
      )}
      <div className="flex min-h-8 min-w-0 flex-1 items-center">
        <PropertyValue property={property} onChange={onChange} />
      </div>
    </li>
  );
}
