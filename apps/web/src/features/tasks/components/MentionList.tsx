import type { Person } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";

interface MentionListProps {
  people: Person[];
  active: number;
  onPick: (person: Person) => void;
}

// The people an @ in a comment can turn into; the text field keeps the focus.
export function MentionList({ people, active, onPick }: MentionListProps) {
  return (
    <ul role="listbox" aria-label="People to mention" className="p-1">
      {people.map((person, index) => (
        <li
          key={person.id}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(person);
          }}
          className={cn(
            "flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-border/70",
            index === active && "bg-border/70",
          )}
        >
          <span aria-hidden className="flex">
            <Avatar name={person.name} src={person.image} size="sm" />
          </span>
          <span className="truncate">{person.name}</span>
        </li>
      ))}
    </ul>
  );
}
