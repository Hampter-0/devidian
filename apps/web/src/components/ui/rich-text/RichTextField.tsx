import type { Person } from "@devidian/shared";
import { EditorContent, type Editor } from "@tiptap/react";
import { Popover } from "radix-ui";
import { useMemo, type KeyboardEvent } from "react";
import { cn } from "../../../lib/cn.js";
import { EmojiChoices } from "../EmojiChoices.js";
import { CommandList } from "./CommandList.js";
import { LinkForm } from "./LinkForm.js";
import { MentionList } from "./MentionList.js";
import { NoteList } from "./NoteList.js";
import { TagList } from "./TagList.js";
import type { RichTextState } from "./use-rich-text.js";
import { usePersonCard } from "./use-person-card.js";
import { useSuggestions } from "./use-suggestions.js";

interface RichTextFieldProps {
  state: RichTextState;
  people: Person[];
  className?: string;
  // Keys the lists at the cursor have no use for.
  onKey?: (event: KeyboardEvent) => void;
}

function atCursor(editor: Editor) {
  const { left, top, bottom } = editor.view.coordsAtPos(editor.state.selection.from);
  return new DOMRect(left, top, 0, bottom - top);
}

function keepFocus(event: Event) {
  event.preventDefault();
}

// The text itself, with what opens at the cursor: commands, people, notes, tags, emoji or a link.
export function RichTextField({ state, people, className, onKey }: RichTextFieldProps) {
  const { editor, panel, setPanel } = state;
  const suggestions = useSuggestions(state, people);
  const { commands, persons, found, notes, tags, active } = suggestions;
  const person = usePersonCard();
  const cursor = useMemo(
    () => ({ current: { getBoundingClientRect: () => atCursor(editor) } }),
    [editor],
  );
  let notesLabel = "Notes to link to";
  if (suggestions.trigger?.embed) {
    notesLabel = "Notes to embed";
  }
  const mentions = persons.length + found.length;
  const listing = !panel && commands.length + mentions + notes.length + tags.length > 0;
  function close() {
    setPanel(undefined);
  }

  function handleKey(event: KeyboardEvent) {
    suggestions.handleKey(event);
    if (!event.defaultPrevented) {
      onKey?.(event);
    }
  }

  return (
    <div className={cn("min-w-0", className)} onKeyDownCapture={handleKey} {...person.handlers}>
      <EditorContent editor={editor} />
      {person.card}
      <Popover.Root
        open={listing || panel !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            close();
          }
        }}
      >
        <Popover.Anchor virtualRef={cursor} />
        <Popover.Portal>
          <Popover.Content
            key={`${panel ?? "list"}-${String(suggestions.trigger?.from)}`}
            align="start"
            sideOffset={6}
            collisionPadding={8}
            aria-label="Insert"
            onOpenAutoFocus={(event) => {
              if (listing) {
                keepFocus(event);
              }
            }}
            // The list goes when the text loses focus, and must not take a panel with it.
            onFocusOutside={(event) => {
              if (listing) {
                event.preventDefault();
              }
            }}
            onCloseAutoFocus={keepFocus}
            // Keys typed in here aren't meant for the text or the form around it.
            onKeyDown={(event) => {
              event.stopPropagation();
            }}
            className="z-50 w-64 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-panel-raised shadow-xl shadow-black/40"
          >
            {listing && commands.length > 0 && (
              <CommandList commands={commands} active={active} onPick={suggestions.pickCommand} />
            )}
            {listing && mentions > 0 && (
              <MentionList
                people={persons}
                found={found}
                active={active}
                onPick={suggestions.pickPerson}
                onPickFound={suggestions.pickFound}
              />
            )}
            {listing && notes.length > 0 && (
              <NoteList
                label={notesLabel}
                titles={notes}
                active={active}
                onPick={suggestions.pickNote}
              />
            )}
            {listing && tags.length > 0 && (
              <TagList tags={tags} active={active} onPick={suggestions.pickTag} />
            )}
            {panel === "emoji" && (
              <EmojiChoices
                onPick={(emoji) => {
                  close();
                  editor.chain().focus().insertContent(emoji).run();
                }}
              />
            )}
            {panel === "link" && <LinkForm editor={editor} onDone={close} />}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
