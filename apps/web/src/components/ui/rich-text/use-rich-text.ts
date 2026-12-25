import type { Person } from "@devidian/shared";
import Placeholder from "@tiptap/extension-placeholder";
import { useEditor, type Editor } from "@tiptap/react";
import { useEffect, useMemo, useState } from "react";
import { RICH_TEXT } from "./extensions.js";
import { parseMarkdown, toMarkdown } from "./markdown.js";
import { MentionNames, mentionPeople } from "./mention-names.js";
import { NoteNames, setLinkedNotes, setNoteTitles, type LinkedNotes } from "./note-names.js";
import { setTextTags, TagNames, type TextTags } from "./tag-names.js";
import {
  pickTextFiles,
  setTextFiles,
  takeFiles,
  TextFiles,
  type TextFilesHandlers,
} from "./text-files.js";

interface RichTextOptions {
  label: string;
  placeholder: string;
  initial: string;
  people: Person[];
  autoFocus?: boolean;
  readOnly?: boolean;
  // Left out for a text that takes no files.
  files?: TextFilesHandlers;
  // Left out for a text that can't link to notes.
  notes?: LinkedNotes;
  // Left out for a text without tags.
  tags?: TextTags;
}

function focusPlace(autoFocus: boolean) {
  if (autoFocus) {
    return "end";
  }
  return false;
}

// What opens at the cursor besides the lists for / and @.
export type Panel = "emoji" | "link";

// An editor for markdown, and what is open at its cursor.
export function useRichText(options: RichTextOptions) {
  const { label, placeholder, initial, people, autoFocus = false, files, notes } = options;
  const { readOnly = false, tags } = options;
  const embeds = notes !== undefined;
  const [panel, setPanel] = useState<Panel>();
  const [text, setText] = useState(initial);
  const extensions = useMemo(
    () => [
      ...RICH_TEXT,
      MentionNames,
      NoteNames,
      TagNames,
      TextFiles,
      Placeholder.configure({
        placeholder: ({ editor }) => {
          if (editor.isFocused) {
            return "Type / for menu";
          }
          return placeholder;
        },
      }),
    ],
    [placeholder],
  );
  const editor = useEditor({
    extensions,
    content: parseMarkdown(initial, { embeds }),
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
    onUpdate: ({ editor: changed }: { editor: Editor }) => {
      setText(toMarkdown(changed.getJSON()));
    },
  });

  useEffect(() => {
    editor.view.dispatch(editor.state.tr.setMeta(mentionPeople, people));
  }, [editor, people]);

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
    knownTags: tags?.known,
    takesFiles: files !== undefined,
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
