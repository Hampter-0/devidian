import { Users, X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { Avatar } from "./Avatar.js";
import { usePickSearch, type PickOption } from "./use-pick-search.js";

interface PickFieldProps<Option> {
  label: string;
  placeholder?: string;
  // Names the list of matches, and what to say when there are none.
  listLabel: string;
  emptyText: string;
  options: Option[];
  picked: PickOption[];
  onAdd: (option: Option) => void;
  onRemove: (option: PickOption) => void;
  // Shown at the end of the field.
  after?: ReactNode;
}

// Without an image field it is a team.
function OptionIcon({ option, className }: { option: PickOption; className?: string }) {
  if (option.image === undefined) {
    return <Users aria-hidden className={cn("size-6 shrink-0 p-0.5", className)} />;
  }
  return (
    <span aria-hidden className="flex">
      <Avatar name={option.name} src={option.image} size="sm" className={className} />
    </span>
  );
}

function PickedChip({ option, onRemove }: { option: PickOption; onRemove: () => void }) {
  return (
    <span className="flex h-6 max-w-full items-center gap-1 rounded bg-border px-1 text-sm">
      <OptionIcon option={option} className="size-4 p-0 text-[8px]" />
      <span className="truncate">{option.name}</span>
      <button
        type="button"
        aria-label={`Remove ${option.name}`}
        onClick={onRemove}
        className="cursor-pointer rounded text-text-muted hover:text-text"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

// A text field that holds people or teams as chips, with the ones that match what you type under it.
export function PickField<Option extends PickOption>(props: PickFieldProps<Option>) {
  const { label, placeholder = "", listLabel, emptyText, options, picked } = props;
  const { onAdd, onRemove, after } = props;
  const search = usePickSearch({ options, picked, onAdd, onRemove });
  const listId = useId();
  let hint = "";
  if (picked.length === 0) {
    hint = placeholder;
  }
  return (
    <div className="relative min-w-0 flex-1">
      <div className="flex min-h-9 items-center rounded-md border border-text-muted/40 bg-bg pr-1 pl-1.5 focus-within:border-obsidian-500 focus-within:ring-1 focus-within:ring-obsidian-500">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 py-1">
          {picked.map((option) => (
            <PickedChip
              key={option.id}
              option={option}
              onRemove={() => {
                onRemove(option);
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
          aria-label={listLabel}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {search.matches.map((option, index) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={index === search.active}
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                search.pick(option);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-border/70 aria-selected:bg-border/70"
            >
              <OptionIcon option={option} />
              <span className="truncate">{option.name}</span>
              <span className="ml-auto truncate text-xs text-text-muted">{option.detail}</span>
            </button>
          ))}
          {search.matches.length === 0 && (
            <p className="px-2.5 py-2 text-sm text-text-muted">{emptyText}</p>
          )}
        </div>
      )}
    </div>
  );
}
