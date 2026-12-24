import {
  emptyProperty,
  propertyNameSchema,
  PROPERTY_TYPES,
  TAGS,
  type NoteProperty,
  type PropertyType,
} from "@devidian/shared";
import { Plus } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Input } from "../../../components/ui/Input.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { ToggleChip } from "../../../components/ui/ToggleChip.js";
import { TYPE_ICONS, TYPE_LABELS } from "../property-types.js";
import { useVaultContext } from "../vault-context.js";

interface AddPropertyProps {
  // The names this note has, in lower case.
  taken: string[];
  onAdd: (property: NoteProperty) => void;
}

const NO_TAGS: NoteProperty = { type: "tags", name: TAGS, value: [] };

// A new property, or one that other notes in the vault have.
export function AddProperty({ taken, onAdd }: AddPropertyProps) {
  const { vault } = useVaultContext();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<PropertyType>("text");
  const needle = name.trim().toLowerCase();
  const known = [NO_TAGS, ...vault.properties.map((one) => emptyProperty(one.name, one.type))];
  const matches = known
    .filter((property) => !taken.includes(property.name.toLowerCase()))
    .filter((property) => property.name.toLowerCase().includes(needle))
    .slice(0, 6);
  const parsed = propertyNameSchema.safeParse(name);
  const exact = matches.find((property) => property.name.toLowerCase() === needle);
  const canAdd = !taken.includes(needle) && (parsed.success || exact !== undefined);

  function add(property: NoteProperty) {
    setOpen(false);
    setName("");
    setType("text");
    onAdd(property);
  }

  function submit() {
    if (!canAdd) {
      return;
    }
    add(exact ?? emptyProperty(parsed.data ?? needle, type));
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="sm" className="-ml-2 text-text-muted">
          <Plus />
          Add property
        </Button>
      </Popover.Trigger>
      <PopoverPanel aria-label="Add property" className="w-72 space-y-3 p-3">
        <Input
          autoFocus
          aria-label="Property name"
          placeholder="Name"
          maxLength={60}
          value={name}
          className="h-9"
          onChange={(event) => {
            setName(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
        />
        {matches.length > 0 && (
          <ul aria-label="Properties in this vault">
            {matches.map((property) => {
              const Icon = TYPE_ICONS[property.type];
              return (
                <li key={property.name}>
                  <button
                    type="button"
                    className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-border/70"
                    onClick={() => {
                      add(property);
                    }}
                  >
                    <Icon className="size-4 shrink-0 text-text-muted" />
                    <span className="truncate">{property.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {needle !== "" && !exact && (
          <div className="flex flex-wrap gap-1.5">
            {PROPERTY_TYPES.map((option) => {
              const Icon = TYPE_ICONS[option];
              return (
                <ToggleChip
                  key={option}
                  active={option === type}
                  icon={<Icon />}
                  label={TYPE_LABELS[option]}
                  onClick={() => {
                    setType(option);
                  }}
                />
              );
            })}
          </div>
        )}
        {taken.includes(needle) && (
          <p className="text-sm text-text-muted">This note already has that property.</p>
        )}
        <Button size="sm" className="w-full" disabled={!canAdd} onClick={submit}>
          Add
        </Button>
      </PopoverPanel>
    </Popover.Root>
  );
}
