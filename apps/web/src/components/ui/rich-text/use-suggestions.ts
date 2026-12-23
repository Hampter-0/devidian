import type { Person } from "@devidian/shared";
import { useEditorState } from "@tiptap/react";
import { useState, type KeyboardEvent } from "react";
import { matchingCommands, type TextCommand } from "./commands.js";
import { matchingPeople } from "./mentions.js";
import { triggerAt } from "./trigger.js";
import type { RichTextState } from "./use-rich-text.js";

const PEOPLE_SHOWN = 6;
const NOTES_SHOWN = 8;

// Titles that start with what is typed come first.
function matchingTitles(titles: string[], query: string) {
  const needle = query.trim().toLowerCase();
  const starts = (title: string) => Number(title.toLowerCase().startsWith(needle));
  return titles
    .filter((title) => title.toLowerCase().includes(needle))
    .sort((a, b) => starts(b) - starts(a))
    .slice(0, NOTES_SHOWN);
}

function step(key: string, active: number, count: number) {
  if (key === "ArrowDown") {
    return (active + 1) % count;
  }
  return (active + count - 1) % count;
}

// The commands, people or notes that fit what is typed after a /, @ or [[.
export function useSuggestions(
  { editor, setPanel, takesFiles, pickFor, noteTitles }: RichTextState,
  people: Person[],
) {
  const trigger = useEditorState({
    editor,
    selector: (state) => triggerAt(state.editor, noteTitles !== undefined),
  });
  const [choice, setChoice] = useState({ query: "", index: 0 });
  // The /, @ or [[ that Escape closed the list for.
  const [dismissed, setDismissed] = useState<number>();
  if (dismissed !== undefined && trigger?.from !== dismissed) {
    setDismissed(undefined);
  }

  let commands: TextCommand[] = [];
  let persons: Person[] = [];
  let notes: string[] = [];
  if (trigger?.kind === "command" && trigger.from !== dismissed) {
    commands = matchingCommands(trigger.query, takesFiles);
  }
  if (trigger?.kind === "mention" && trigger.from !== dismissed) {
    persons = matchingPeople(people, trigger.query).slice(0, PEOPLE_SHOWN);
  }
  if (trigger?.kind === "note" && trigger.from !== dismissed) {
    notes = matchingTitles(noteTitles ?? [], trigger.query);
  }
  const count = commands.length + persons.length + notes.length;
  let active = 0;
  if (choice.query === trigger?.query && choice.index < count) {
    active = choice.index;
  }

  // The editor again, with the / or @ and what follows it taken out.
  // The focus is there already; asking for it would take it from a panel that opens next.
  function replaced() {
    const to = editor.state.selection.from;
    return editor.chain().deleteRange({ from: trigger?.from ?? to, to });
  }

  function pickCommand(command: TextCommand) {
    const chain = replaced();
    (command.run?.(chain) ?? chain).run();
    setPanel(command.opens);
    if (command.picks) {
      pickFor(command.picks === "images");
    }
  }

  function pickPerson(person: Person) {
    replaced().insertContent(`@${person.name} `).run();
  }

  function pickNote(title: string) {
    replaced()
      .insertContent({ type: "text", text: `[[${title}]]` })
      .run();
  }

  function pick() {
    const [command, person, title] = [commands[active], persons[active], notes[active]];
    if (title) {
      pickNote(title);
    }
    if (command) {
      pickCommand(command);
    }
    if (person) {
      pickPerson(person);
    }
  }

  function handleKey(event: KeyboardEvent) {
    if (count === 0 || event.ctrlKey || event.metaKey) {
      return;
    }
    const keys: Record<string, () => void> = {
      Enter: pick,
      Tab: pick,
      Escape: () => {
        setDismissed(trigger?.from);
      },
    };
    const move = () => {
      setChoice({ query: trigger?.query ?? "", index: step(event.key, active, count) });
    };
    keys.ArrowDown = move;
    keys.ArrowUp = move;
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      action();
    }
  }

  return {
    trigger,
    commands,
    persons,
    notes,
    active,
    pickCommand,
    pickPerson,
    pickNote,
    handleKey,
  };
}
