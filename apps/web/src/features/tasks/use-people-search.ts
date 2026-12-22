import type { Person } from "@devidian/shared";
import { useState, type KeyboardEvent } from "react";
import type { Colleague } from "./task-extras.api.js";
import { usePeople } from "./use-people.js";

const SHOWN = 6;

interface PeopleSearch {
  picked: Person[];
  without?: Person[] | undefined;
  onAdd: (person: Colleague) => void;
  onRemove: (person: Person) => void;
}

// Finds people by name or email while you type, with the keys to pick one or drop the last.
export function usePeopleSearch({ picked, without = [], onAdd, onRemove }: PeopleSearch) {
  const people = usePeople();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const needle = query.trim().toLowerCase();
  const matches = people
    .filter(({ id }) => ![...picked, ...without].some((person) => person.id === id))
    .filter(({ name, email }) => `${name} ${email}`.toLowerCase().includes(needle))
    .slice(0, SHOWN);

  function type(text: string) {
    setQuery(text);
    setActive(0);
  }

  function pick(person: Colleague) {
    onAdd(person);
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
    const person = matches[active];
    const keys: Record<string, () => void> = {
      ArrowDown: () => {
        setActive(Math.min(active + 1, matches.length - 1));
      },
      ArrowUp: () => {
        setActive(Math.max(active - 1, 0));
      },
      Enter: () => {
        if (person) {
          pick(person);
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
