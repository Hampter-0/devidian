import type { Person } from "@devidian/shared";
import Placeholder from "@tiptap/extension-placeholder";
import { useEditor } from "@tiptap/react";
import { useContext, useEffect, useMemo, useState } from "react";
import { RICH_TEXT } from "./extensions.js";
import { parseMarkdown, toMarkdown } from "./markdown.js";
import { MentionNames, setNames } from "./mention-names.js";
import { NoteNames, setLinkedNotes, setNoteTitles, type LinkedNotes } from "./note-names.js";
import { TaskKeysContext } from "./task-refs.js";
import { setTextTags, TagNames, type TextTags } from "./tag-names.js";
import type { SharedDoc } from "../../../lib/live/shared-doc.js";
import { isFromElsewhere, sharedExtensions, type Writer } from "./shared-text.js";
import {
  pickTextFiles,
  setTextFiles,
  takeFiles,
  TextFiles,
  type TextFilesHandlers,
} from "./text-files.js";

interface SharedText {
  doc: SharedDoc;
  writer: Writer;
  // After every change, and whether that was made here.
  onText: (text: string, mine: boolean) => void;
}

interface RichTextOptions {
  label: string;
  placeholder: string;
  // Shown in place of it while the cursor is there.
  focusedPlaceholder?: string;
  initial: string;
  people: Person[];
  autoFocus?: boolean;
  readOnly?: boolean;
  // Left out for a text that takes no files.
  files?: TextFilesHandlers;
  // Left out for a text that can't link to notes.
  notes?: LinkedNotes;
  // Asks for a poll to put at the cursor. Left out for a text that can't hold one.
  onAskPoll?: () => void;
  // Left out for a text without tags.
  tags?: TextTags;
  // For a text people write in together; it is in there already.
  shared?: SharedText;
}

function focusPlace(autoFocus: boolean) {
  if (autoFocus) {
    return "end";
  }
  return false;
}

function textExtensions(shared: RichTextOptions["shared"]) {
  if (shared) {
    return sharedExtensions(shared.doc, shared.writer);
  }
  return RICH_TEXT;
}

function startOf(initial: string, embeds: boolean, isShared: boolean) {
  if (isShared) {
    return undefined;
  }
  return parseMarkdown(initial, { embeds });
}

// What opens at the cursor besides the lists for / and @.
export type Panel = "emoji" | "link";

// An editor for markdown, and what is open at its cursor.
export function useRichText(options: RichTextOptions) {
  const {
    label,
    placeholder,
    focusedPlaceholder = "Type / for menu",
    initial,
    people,
    autoFocus = false,
    files,
    notes,
  } = options;
  const { readOnly = false, tags, shared, onAskPoll } = options;
  const embeds = notes !== undefined;
  const [panel, setPanel] = useState<Panel>();
  const [text, setText] = useState(initial);
  const extensions = useMemo(
    () => [
      ...textExtensions(shared),
      MentionNames,
      NoteNames,
      TagNames,
      TextFiles,
      Placeholder.configure({
        placeholder: ({ editor }) => {
          if (editor.isFocused) {
            return focusedPlaceholder;
          }
          return placeholder;
        },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [placeholder],
  );
  const editor = useEditor({
    extensions,
    content: startOf(initial, embeds, shared !== undefined),
    autofocus: focusPlace(autoFocus),
    editable: !readOnly,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-readonly": String(readOnly),
        "aria-label": label,
        class: "rich-text",
      },
    },
    onUpdate: ({ editor: changed, transaction }) => {
      const next = toMarkdown(changed.getJSON());
      setText(next);
      shared?.onText(next, !isFromElsewhere(transaction));
    },
  });

  const keys = useContext(TaskKeysContext);
  useEffect(() => {
    setNames(editor, { people, keys });
  }, [editor, people, keys]);

  useEffect(() => {
    setTextFiles(editor, files);
    setLinkedNotes(editor, notes);
    setTextTags(editor, tags);
  });

  const titles = notes?.titles;
  useEffect(() => {
    if (titles) {
      setNoteTitles(editor, titles);
    }
  }, [editor, titles]);

  return {
    editor,
    text,
    setText,
    panel,
    setPanel,
    noteTitles: titles,
    // The vault it can link to notes in.
    vaultId: notes?.vaultId,
    knownTags: tags?.known,
    takesFiles: files !== undefined,
    onAskPoll,
    // Gives the text as it is written from then on.
    replace: (markdown: string) => {
      editor.commands.setContent(parseMarkdown(markdown, { embeds }));
      return toMarkdown(editor.getJSON());
    },
    // Adds markdown at the cursor.
    insert: (markdown: string) => {
      editor
        .chain()
        .focus()
        .insertContent(parseMarkdown(markdown, { embeds }).content ?? [])
        .run();
    },
    // For files that are dropped next to the text; they go at its end.
    addFiles: (picked: File[]) => {
      takeFiles(editor, picked, editor.state.doc.content.size);
    },
    pickFor: (imagesOnly: boolean) => {
      pickTextFiles(editor, imagesOnly);
    },
  };
}

export type RichTextState = ReturnType<typeof useRichText>;
