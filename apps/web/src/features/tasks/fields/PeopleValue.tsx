import type { Person } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { ChecklistPopover } from "../../../components/ui/ChecklistPopover.js";
import { VALUE_TRIGGER } from "./value-styles.js";

interface PeopleValueProps {
  people: Person[];
  value: string[];
  label: string;
  onChange: (value: string[]) => void;
}

export function PeopleValue({ people, value, label, onChange }: PeopleValueProps) {
  const options = people.map((person) => ({
    value: person.id,
    label: person.name,
    icon: <Avatar name={person.name} src={person.image} size="sm" />,
  }));
  const picked = people.filter((person) => value.includes(person.id));
  return (
    <ChecklistPopover
      label={label}
      options={options}
      picked={value}
      onChange={onChange}
      trigger={
        <button type="button" aria-label={label} className={VALUE_TRIGGER}>
          <span className="flex shrink-0 -space-x-1.5">
            {picked.slice(0, 3).map((person) => (
              <Avatar
                key={person.id}
                name={person.name}
                src={person.image}
                size="sm"
                className="ring-2 ring-panel"
              />
            ))}
          </span>
          {picked.length === 1 && <span className="truncate">{picked[0]?.name}</span>}
        </button>
      }
    />
  );
}
