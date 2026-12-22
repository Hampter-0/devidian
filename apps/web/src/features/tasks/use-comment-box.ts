import type { Person } from "@devidian/shared";
import { useState, type KeyboardEvent, type RefObject } from "react";
import { matchingPeople, mentionQuery } from "./mentions.js";

const SHOWN = 6;

// The text of a comment and the people an @ in it can turn into.
export function useCommentBox(
  ref: RefObject<HTMLTextAreaElement | null>,
  initial: string,
  people: Person[],
) {
  const [text, setText] = useState(initial);
  const [caret, setCaret] = useState(initial.length);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const query = mentionQuery(text, caret);
  let choices: Person[] = [];
  if (query !== undefined && !dismissed) {
    choices = matchingPeople(people, query).slice(0, SHOWN);
  }

  function change(value: string, at: number) {
    setText(value);
    setCaret(at);
    setActive(0);
    setDismissed(false);
  }

  // Puts text at the cursor, in place of the last `replaced` characters.
  function insert(added: string, replaced = 0) {
    const start = caret - replaced;
    change(text.slice(0, start) + added + text.slice(caret), start + added.length);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(start + added.length, start + added.length);
    });
  }

  function pick(person: Person) {
    insert(`@${person.name} `, (query ?? "").length + 1);
  }

  function startMention() {
    if (caret > 0 && !/\s/.test(text.charAt(caret - 1))) {
      insert(" @");
      return;
    }
    insert("@");
  }

  // Whether the key was meant for the list of people.
  function handleKey(event: KeyboardEvent) {
    const person = choices[active];
    if (!person) {
      return false;
    }
    const last = choices.length - 1;
    const keys: Record<string, () => void> = {
      ArrowDown: () => {
        setActive(Math.min(active + 1, last));
      },
      ArrowUp: () => {
        setActive(Math.max(active - 1, 0));
      },
      Enter: () => {
        pick(person);
      },
      Tab: () => {
        pick(person);
      },
      Escape: () => {
        setDismissed(true);
      },
    };
    const action = keys[event.key];
    if (!action || event.ctrlKey || event.metaKey) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    action();
    return true;
  }

  return { text, choices, active, change, setCaret, insert, pick, startMention, handleKey };
}
