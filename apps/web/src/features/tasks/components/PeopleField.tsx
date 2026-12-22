import type { Person } from "@devidian/shared";
import { X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import type { Colleague } from "../task-extras.api.js";
import { usePeopleSearch } from "../use-people-search.js";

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

function PersonChip({ person, onRemove }: { person: Person; onRemove: () => void }) {
  return (
    <span className="flex h-6 max-w-full items-center gap-1 rounded bg-border px-1 text-sm">
      <span aria-hidden>
        <Avatar name={person.name} src={person.image} className="size-4 text-[8px]" />
      </span>
      <span className="truncate">{person.name}</span>
      <button
        type="button"
        aria-label={`Remove ${person.name}`}
        onClick={onRemove}
        className="cursor-pointer rounded text-text-muted hover:text-text"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

// A text field that holds people as chips, with the ones that match what you type under it.
export function PeopleField(props: PeopleFieldProps) {
  const { label, placeholder = "", picked, without, onAdd, onRemove, after } = props;
  const search = usePeopleSearch({ picked, without, onAdd, onRemove });
  const listId = useId();
  let hint = "";
  if (picked.length === 0) {
    hint = placeholder;
  }
  return (
    <div className="relative min-w-0 flex-1">
      <div className="flex min-h-9 items-center rounded-md border border-text-muted/40 bg-bg pr-1 pl-1.5 focus-within:border-obsidian-500 focus-within:ring-1 focus-within:ring-obsidian-500">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 py-1">
          {picked.map((person) => (
            <PersonChip
              key={person.id}
              person={person}
              onRemove={() => {
                onRemove(person);
              }}
            />
          ))}
          <input
            autoFocus
            role="combobox"
            aria-label={label}
            aria-expanded={search.listed}
            aria-controls={listId}
            placeholder={hint}
            value={search.query}
            onChange={(event) => {
              search.type(event.target.value);
            }}
            onKeyDown={search.onKeyDown}
            className="h-6 min-w-24 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-text-muted"
          />
        </div>
        {after}
      </div>
      {search.listed && (
        <div
          id={listId}
          role="listbox"
          aria-label="People"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {search.matches.map((person, index) => (
            <button
              key={person.id}
              type="button"
              role="option"
              aria-selected={index === search.active}
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                search.pick(person);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-border/70 aria-selected:bg-border/70"
            >
              <span aria-hidden className="flex">
                <Avatar name={person.name} src={person.image} size="sm" />
              </span>
              <span className="truncate">{person.name}</span>
              <span className="ml-auto truncate text-xs text-text-muted">{person.email}</span>
            </button>
          ))}
          {search.matches.length === 0 && (
            <p className="px-2.5 py-2 text-sm text-text-muted">
              No one else with that name or email
            </p>
          )}
        </div>
      )}
    </div>
  );
}
