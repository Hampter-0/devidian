import { tagSchema, withType, type NoteProperty } from "@devidian/shared";
import { ChipsField } from "../../../components/ui/ChipsField.js";
import { allTags } from "../tag-tree.js";
import { useVaultContext } from "../vault-context.js";
import { PropertyDate } from "./PropertyDate.js";
import { PropertyText } from "./PropertyText.js";

interface PropertyValueProps {
  property: NoteProperty;
  onChange: (property: NoteProperty) => void;
}

function listItem(text: string) {
  return text.trim().slice(0, 200) || undefined;
}

export function PropertyValue({ property, onChange }: PropertyValueProps) {
  const { vault, filter } = useVaultContext();
  const { name } = property;
  switch (property.type) {
    case "tags":
      return (
        <ChipsField
          label={name}
          placeholder="Add a tag"
          values={property.value}
          suggestions={allTags(vault.notes)}
          parse={(text) => tagSchema.safeParse(text).data}
          onChange={(value) => {
            onChange({ ...property, value });
          }}
          onOpen={filter.showTag}
        />
      );
    case "list":
      return (
        <ChipsField
          label={name}
          placeholder="Empty"
          values={property.value}
          parse={listItem}
          onChange={(value) => {
            onChange({ ...property, value });
          }}
        />
      );
    case "checkbox":
      return (
        <input
          type="checkbox"
          aria-label={name}
          checked={property.value}
          onChange={(event) => {
            onChange({ ...property, value: event.target.checked });
          }}
          className="size-4 cursor-pointer accent-obsidian-500"
        />
      );
    case "number":
      return (
        <PropertyText
          numeric
          label={name}
          value={String(property.value ?? "")}
          onChange={(text) => {
            const next = withType({ type: "text", name, value: text }, "number");
            // What isn't a number leaves the value as it was.
            if (next.value === null && text.trim() !== "") {
              return;
            }
            onChange(next);
          }}
        />
      );
    case "text":
      return (
        <PropertyText
          label={name}
          value={property.value}
          onChange={(value) => {
            onChange({ ...property, value });
          }}
        />
      );
    default:
      return (
        <PropertyDate
          label={name}
          value={property.value}
          withTime={property.type === "datetime"}
          onChange={(value) => {
            onChange({ ...property, value });
          }}
        />
      );
  }
}
