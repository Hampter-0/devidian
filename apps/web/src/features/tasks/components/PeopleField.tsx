import type { Person } from "@devidian/shared";
import type { ReactNode } from "react";
import { PickField } from "../../../components/ui/PickField.js";
import type { Colleague } from "../task-extras.api.js";
import { usePeople } from "../use-people.js";

interface PeopleFieldProps {
  label: string;
  placeholder?: string;
  picked: Person[];
  // People to leave out of the list, besides the picked ones.
  without?: Person[];
  onAdd: (person: Colleague) => void;
  onRemove: (person: Person) => void;
  // Shown at the end of the field.
  after?: ReactNode;
}

// Finds colleagues by name or email.
export function PeopleField({ without = [], onRemove, ...props }: PeopleFieldProps) {
  const people = usePeople();
  const options = people
    .filter(({ id }) => !without.some((person) => person.id === id))
    .map((person) => ({ ...person, detail: person.email }));
  return (
    <PickField
      {...props}
      listLabel="People"
      emptyText="No one else with that name or email"
      options={options}
      onRemove={({ id }) => {
        props.picked.filter((person) => person.id === id).forEach(onRemove);
      }}
    />
  );
}
