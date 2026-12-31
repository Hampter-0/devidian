import { EVERYONE, sameTag, tagPlaces, uniqueTags, type Person } from "@devidian/shared";
import { useEditorState } from "@tiptap/react";
import { useState, type KeyboardEvent } from "react";
import { matchingCommands, type TextCommand } from "./commands.js";
import type { FoundMention } from "./mention-context.js";
import { matchingPeople } from "./mentions.js";
import { triggerAt } from "./trigger.js";
import { useFoundMentions } from "./use-found-mentions.js";
import type { RichTextState } from "./use-rich-text.js";

const PEOPLE_SHOWN = 6;
const NAMES_SHOWN = 8;

// Names that start with what is typed come first.
function matchingNames(names: string[], query: string) {
  const needle = query.trim().toLowerCase();
  const starts = (name: string) => Number(name.toLowerCase().startsWith(needle));
  return names
    .filter((name) => name.toLowerCase().includes(needle))
    .sort((a, b) => starts(b) - starts(a))
    .slice(0, NAMES_SHOWN);
}

// Nothing for a tag that is all there, so Enter goes on to the next line.
function matchingTags(tags: string[], query: string) {
  if (tags.some((tag) => sameTag(tag, query))) {
    return [];
  }
  return matchingNames(tags, query);
}

// The tags in the text, without the one being typed.
function otherTags(text: string, query: string) {
  const tags = tagPlaces(text).map(({ tag }) => tag);
  const typed = tags.findIndex((tag) => sameTag(tag, query));
  return tags.filter((_, index) => index !== typed);
}

function step(key: string, active: number, count: number) {
  if (key === "ArrowDown") {
    return (active + 1) % count;
  }
  return (active + count - 1) % count;
}

// The commands, people, tags or notes that fit what is typed after a /, @, # or [[.
export function useSuggestions(state: RichTextState, people: Person[]) {
  const { editor, setPanel, takesFiles, pickFor, noteTitles, vaultId, knownTags, text } = state;
  const { onAskPoll } = state;
  const trigger = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      triggerAt(current, {
        notes: noteTitles !== undefined,
        tags: knownTags !== undefined,
      }),
  });
  const [choice, setChoice] = useState({ query: "", index: 0 });
  // The /, @, # or [[ that Escape closed the list for.
  const [dismissed, setDismissed] = useState<number>();
  if (dismissed !== undefined && trigger?.from !== dismissed) {
    setDismissed(undefined);
  }

  let mentioned: string | undefined;
  if (trigger?.kind === "mention" && trigger.from !== dismissed) {
    mentioned = trigger.query;
  }
  const found = useFoundMentions(mentioned, people);
  let commands: TextCommand[] = [];
  let persons: Person[] = [];
  let notes: string[] = [];
  let tags: string[] = [];
  if (trigger?.kind === "command" && trigger.from !== dismissed) {
    commands = matchingCommands(trigger.query, {
      takesFiles,
      linksNotes: noteTitles !== undefined,
      holdsPolls: onAskPoll !== undefined,
    });
  }
  if (mentioned !== undefined) {
    const fitting = matchingPeople(people, mentioned);
    persons = [
      ...fitting.filter(({ id }) => id !== EVERYONE.id).slice(0, PEOPLE_SHOWN),
      ...fitting.filter(({ id }) => id === EVERYONE.id),
    ];
  }
  if (trigger?.kind === "note" && trigger.from !== dismissed) {
    notes = matchingNames(noteTitles ?? [], trigger.query);
  }
  if (trigger?.kind === "tag" && trigger.from !== dismissed) {
    const all = uniqueTags([...(knownTags ?? []), ...otherTags(text, trigger.query)]);
    tags = matchingTags(all, trigger.query);
  }
  const count = commands.length + persons.length + found.length + notes.length + tags.length;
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
    if (command.polls) {
      onAskPoll?.();
    }
  }

  function pickPerson(person: Person) {
    replaced().insertContent(`@${person.name} `).run();
  }

  function pickFound({ kind, label, reference, href, vaultId: home }: FoundMention) {
    if (kind === "task") {
      replaced()
        .insertContent(`${reference ?? label} `)
        .run();
      return;
    }
    // A note next to this one is linked by its name, so it stays right when that changes.
    if (home !== undefined && home === vaultId && noteTitles?.includes(label)) {
      replaced().insertContent(`[[${label}]] `).run();
      return;
    }
    replaced()
      .insertContent([
        { type: "text", text: label, marks: [{ type: "link", attrs: { href } }] },
        { type: "text", text: " " },
      ])
      .run();
  }

  function pickNote(title: string) {
    if (trigger?.embed) {
      replaced().insertContent({ type: "noteEmbed", attrs: { title } }).run();
      return;
    }
    replaced()
      .insertContent({ type: "text", text: `[[${title}]]` })
      .run();
  }

  function pickTag(tag: string) {
    replaced()
      .insertContent({ type: "text", text: `#${tag} ` })
      .run();
  }

  function pick() {
    const [command, person, title] = [commands[active], persons[active], notes[active]];
    const tag = tags[active];
    const other = found[active - persons.length];
    if (other) {
      pickFound(other);
    }
    if (tag) {
      pickTag(tag);
    }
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
    found,
    notes,
    tags,
    active,
    pickCommand,
    pickPerson,
    pickFound,
    pickNote,
    pickTag,
    handleKey,
  };
}
