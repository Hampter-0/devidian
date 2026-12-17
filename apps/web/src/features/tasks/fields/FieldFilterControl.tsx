import type { Field, Person } from "@devidian/shared";
import { FilterChoice, FilterList, personOptions } from "../components/FilterControls.js";
import { hasFilterList } from "../filter-fields.js";
import { withFieldFilter, type ViewChanges, type ViewSettings } from "../view-settings.js";

interface FieldFilterControlProps {
  field: Field;
  settings: ViewSettings;
  people: Person[];
  onChange: (changes: ViewChanges) => void;
}

const PRESENCE = [
  { value: "set", label: "Has a value" },
  { value: "none", label: "Is empty" },
];

function optionsOf(field: Field, people: Person[]) {
  if (field.type === "people") {
    return personOptions(people, "Nobody");
  }
  const options = field.options.map((option) => ({
    value: option.id,
    label: option.name,
    icon: <span className="size-2.5 rounded-full" style={{ backgroundColor: option.color }} />,
  }));
  return [...options, { value: "none", label: "No value" }];
}

// A custom field's filter: options or people to tick, or whether it has a value.
export function FieldFilterControl({ field, settings, people, onChange }: FieldFilterControlProps) {
  const label = `${field.name} filter`;
  const picked = settings.fields?.[field.id];
  if (hasFilterList(field)) {
    return (
      <FilterList
        label={label}
        options={optionsOf(field, people)}
        picked={picked}
        toChanges={(values) => withFieldFilter(settings, field.id, values)}
        onChange={onChange}
      />
    );
  }
  return (
    <FilterChoice
      label={label}
      choices={PRESENCE}
      value={picked?.[0]}
      toChanges={(value) => withFieldFilter(settings, field.id, [value])}
      onChange={onChange}
    />
  );
}
