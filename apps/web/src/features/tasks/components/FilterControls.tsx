import type { Person } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { ChecklistPopover, type ChecklistOption } from "../../../components/ui/ChecklistPopover.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { choiceLabel } from "../filter-choices.js";
import type { ViewChanges } from "../view-settings.js";

function pickedLabel<T extends string>(choices: { value: T; label: string }[], value?: T) {
  if (value === undefined) {
    return "Pick one";
  }
  return choiceLabel(choices, value);
}

// One value from a short list, such as a range of days.
export function FilterChoice<T extends string>(props: {
  label: string;
  choices: { value: T; label: string }[];
  value: T | undefined;
  toChanges: (value: T) => ViewChanges;
  onChange: (changes: ViewChanges) => void;
}) {
  const { label, choices, value, toChanges, onChange } = props;
  return (
    <DropdownMenu
      modal={false}
      trigger={
        <Button variant="secondary" size="sm" aria-label={label}>
          {pickedLabel(choices, value)}
          <ChevronDown />
        </Button>
      }
      items={choices.map((choice) => ({
        label: choice.label,
        checked: choice.value === value,
        onSelect: () => {
          onChange(toChanges(choice.value));
        },
      }))}
    />
  );
}

// Several values to tick, such as people or labels.
export function FilterList(props: {
  label: string;
  options: ChecklistOption[];
  picked: string[] | undefined;
  toChanges: (picked: string[]) => ViewChanges;
  onChange: (changes: ViewChanges) => void;
}) {
  const picked = props.picked ?? [];
  const names = props.options.filter((option) => picked.includes(option.value));
  return (
    <ChecklistPopover
      label={props.label}
      options={props.options}
      picked={picked}
      onChange={(picked) => {
        props.onChange(props.toChanges(picked));
      }}
      trigger={
        <Button variant="secondary" size="sm" aria-label={props.label} className="max-w-64">
          <span className="truncate">
            {names.map((option) => option.label).join(", ") || "Pick some"}
          </span>
          <ChevronDown />
        </Button>
      }
    />
  );
}

export function personOptions(people: Person[], noneLabel: string): ChecklistOption[] {
  return [
    ...people.map((person) => ({
      value: person.id,
      label: person.name,
      icon: <Avatar name={person.name} src={person.image} size="sm" />,
    })),
    { value: "none", label: noneLabel },
  ];
}
