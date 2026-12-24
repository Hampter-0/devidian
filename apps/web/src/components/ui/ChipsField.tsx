import { X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

interface ChipsFieldProps {
  label: string;
  placeholder: string;
  values: string[];
  // Shown while you type.
  suggestions?: string[];
  // Gives undefined for what can't be added.
  parse: (text: string) => string | undefined;
  onChange: (values: string[]) => void;
  onOpen?: (value: string) => void;
}

const SHOWN = 6;

const same = (one: string, other: string) => one.toLowerCase() === other.toLowerCase();

// Short texts as chips; Enter or a comma adds what is typed.
export function ChipsField(props: ChipsFieldProps) {
  const { label, placeholder, values, suggestions = [], parse, onChange, onOpen } = props;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const needle = query.trim().replace(/^#/, "").toLowerCase();
  const matches = suggestions
    .filter((option) => needle !== "" && option.toLowerCase().includes(needle))
    .filter((option) => !values.some((value) => same(value, option)))
    .slice(0, SHOWN);
  const invalid = needle !== "" && parse(query) === undefined;

  function type(text: string) {
    setQuery(text);
    setActive(-1);
  }

  function add(text: string) {
    const value = parse(text);
    if (value === undefined) {
      return;
    }
    type("");
    if (!values.some((other) => same(other, value))) {
      onChange([...values, value]);
    }
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === "Backspace" && query === "" && values.length > 0) {
      onChange(values.slice(0, -1));
      return;
    }
    const keys: Record<string, () => void> = {
      Enter: () => {
        add(matches[active] ?? query);
      },
      ",": () => {
        add(query);
      },
      Escape: () => {
        type("");
      },
      ArrowDown: () => {
        setActive(Math.min(active + 1, matches.length - 1));
      },
      ArrowUp: () => {
        setActive(Math.max(active - 1, -1));
      },
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  return (
    <div className="relative flex min-h-8 min-w-0 flex-1 flex-wrap items-center gap-1 py-1">
      {values.map((value) => (
        <span
          key={value}
          className="flex h-6 max-w-full items-center gap-1 rounded-full bg-obsidian-500/15 pr-1 pl-2.5 text-xs text-obsidian-300"
        >
          {onOpen && (
            <button
              type="button"
              className="cursor-pointer truncate hover:underline"
              onClick={() => {
                onOpen(value);
              }}
            >
              {value}
            </button>
          )}
          {!onOpen && <span className="truncate">{value}</span>}
          <button
            type="button"
            aria-label={`Remove ${value}`}
            className="cursor-pointer rounded-full p-0.5 hover:bg-obsidian-500/30"
            onClick={() => {
              onChange(values.filter((other) => other !== value));
            }}
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        aria-label={label}
        aria-invalid={invalid}
        placeholder={(values.length === 0 && placeholder) || undefined}
        value={query}
        onChange={(event) => {
          type(event.target.value);
        }}
        onKeyDown={handleKey}
        onBlur={() => {
          add(query);
        }}
        className="h-6 min-w-10 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted aria-invalid:text-danger"
      />
      {matches.length > 0 && (
        <ul
          role="listbox"
          aria-label={`Suggestions for ${label}`}
          className="absolute top-full left-0 z-20 w-56 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {matches.map((option, index) => (
            <li
              key={option}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => {
                event.preventDefault();
                add(option);
              }}
              className="cursor-pointer truncate rounded-md px-2.5 py-1.5 text-sm hover:bg-border/70 aria-selected:bg-border/70"
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
