import type { Person } from "@devidian/shared";
import { useEditorState } from "@tiptap/react";
import { useState, type KeyboardEvent } from "react";
import { matchingCommands, type TextCommand } from "./commands.js";
import { matchingPeople } from "./mentions.js";
import { triggerAt } from "./trigger.js";
import type { RichTextState } from "./use-rich-text.js";

const PEOPLE_SHOWN = 6;

function step(key: string, active: number, count: number) {
  if (key === "ArrowDown") {
    return (active + 1) % count;
  }
  return (active + count - 1) % count;
}

// The commands or people that fit what is typed after a / or @.
export function useSuggestions(
  { editor, setPanel, takesFiles, pickFor }: RichTextState,
  people: Person[],
) {
  const trigger = useEditorState({ editor, selector: (state) => triggerAt(state.editor) });
  const [choice, setChoice] = useState({ query: "", index: 0 });
  // The / or @ that Escape closed the list for.
  const [dismissed, setDismissed] = useState<number>();
  if (dismissed !== undefined && trigger?.from !== dismissed) {
    setDismissed(undefined);
  }

  let commands: TextCommand[] = [];
  let persons: Person[] = [];
  if (trigger?.kind === "command" && trigger.from !== dismissed) {
    commands = matchingCommands(trigger.query, takesFiles);
  }
  if (trigger?.kind === "mention" && trigger.from !== dismissed) {
    persons = matchingPeople(people, trigger.query).slice(0, PEOPLE_SHOWN);
  }
  const count = commands.length + persons.length;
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

  function pick() {
    const [command, person] = [commands[active], persons[active]];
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

  return { trigger, commands, persons, active, pickCommand, pickPerson, handleKey };
}
