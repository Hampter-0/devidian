import { useState, type KeyboardEvent } from "react";

const SHOWN = 6;

export interface PickOption {
  id: string;
  name: string;
  image?: string | null;
  // Shown after the name, and found by as well.
  detail?: string;
}

interface PickSearch<Option> {
  options: Option[];
  picked: PickOption[];
  onAdd: (option: Option) => void;
  onRemove: (option: PickOption) => void;
}

// Finds options by name while you type, with the keys to pick one or drop the last.
export function usePickSearch<Option extends PickOption>(search: PickSearch<Option>) {
  const { options, picked, onAdd, onRemove } = search;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const needle = query.trim().toLowerCase();
  const matches = options
    .filter(({ id }) => !picked.some((option) => option.id === id))
    .filter(({ name, detail = "" }) => `${name} ${detail}`.toLowerCase().includes(needle))
    .slice(0, SHOWN);

  function type(text: string) {
    setQuery(text);
    setActive(0);
  }

  function pick(option: Option) {
    onAdd(option);
    type("");
  }

  function dropLast() {
    const last = picked.at(-1);
    if (last) {
      onRemove(last);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (query === "") {
      if (event.key === "Backspace") {
        dropLast();
      }
      return;
    }
    const option = matches[active];
    const keys: Record<string, () => void> = {
      ArrowDown: () => {
        setActive(Math.min(active + 1, matches.length - 1));
      },
      ArrowUp: () => {
        setActive(Math.max(active - 1, 0));
      },
      Enter: () => {
        if (option) {
          pick(option);
        }
      },
      Escape: () => {
        type("");
      },
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      action();
    }
  }

  return { query, type, matches, active, pick, onKeyDown, listed: needle !== "" };
}
