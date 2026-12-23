import type { Person } from "@devidian/shared";
import Placeholder from "@tiptap/extension-placeholder";
import { useEditor, type Editor } from "@tiptap/react";
import { useEffect, useMemo, useState } from "react";
import { RICH_TEXT } from "./extensions.js";
import { parseMarkdown, toMarkdown } from "./markdown.js";
import { MentionNames, mentionPeople } from "./mention-names.js";
import { pickTextFiles, setTextFiles, TextFiles, type TextFilesHandlers } from "./text-files.js";

interface RichTextOptions {
  label: string;
  placeholder: string;
  initial: string;
  people: Person[];
  autoFocus?: boolean;
  // Left out for a text that takes no files.
  files?: TextFilesHandlers;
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
  const { label, placeholder, initial, people, autoFocus = false, files } = options;
  const [panel, setPanel] = useState<Panel>();
  const [text, setText] = useState(initial);
  const extensions = useMemo(
    () => [
      ...RICH_TEXT,
      MentionNames,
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
    content: parseMarkdown(initial),
    autofocus: focusPlace(autoFocus),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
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
  });

  return {
    editor,
    text,
    panel,
    setPanel,
    takesFiles: files !== undefined,
    pickFor: (imagesOnly: boolean) => {
      pickTextFiles(editor, imagesOnly);
    },
  };
}

export type RichTextState = ReturnType<typeof useRichText>;
