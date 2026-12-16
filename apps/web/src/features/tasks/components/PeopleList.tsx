import type { Person } from "@devidian/shared";
import { Check } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";

interface PeopleListProps {
  people: Person[];
  isPicked: (person: Person) => boolean;
  onToggle: (person: Person) => void;
}

// The people you can tick in an assignee popover; it stays open while you tick them.
export function PeopleList({ people, isPicked, onToggle }: PeopleListProps) {
  return people.map((person) => {
    const picked = isPicked(person);
    return (
      <button
        key={person.id}
        type="button"
        aria-pressed={picked}
        onClick={() => {
          onToggle(person);
        }}
        className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text hover:bg-border/70"
      >
        <span aria-hidden>
          <Avatar name={person.name} src={person.image} size="sm" className="size-5 text-[9px]" />
        </span>
        <span className="flex-1 truncate text-left">{person.name}</span>
        <Check className={cn("size-4 text-obsidian-500", !picked && "invisible")} />
      </button>
    );
  });
}

export const PEOPLE_POPOVER =
  "z-50 max-h-80 w-60 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40";
