import type { Editor } from "@tiptap/react";
import { mentionQuery } from "./mentions.js";

export interface Trigger {
  kind: "command" | "mention" | "note";
  query: string;
  // Where the /, @ or [[ itself is.
  from: number;
}

function commandQuery(text: string) {
  return /(?:^|\s)\/(\p{L}*(?: \p{L}*)?)$/u.exec(text)?.[1];
}

// What is typed after [[, unless the cursor is in a link that is already there.
function noteQuery(before: string, after: string) {
  if (/^[^[\]\n]*\]\]/.test(after)) {
    return undefined;
  }
  return /\[\[([^[\]|#\n]*)$/.exec(before)?.[1];
}

// The /, @ or [[ being typed right before the cursor, if any. In code they are just characters.
export function triggerAt(editor: Editor, linksNotes = false): Trigger | null {
  const { $from, empty, from } = editor.state.selection;
  if (!empty || !editor.isFocused || editor.isActive("code") || editor.isActive("codeBlock")) {
    return null;
  }
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "\n");
  const after = $from.parent.textBetween(
    $from.parentOffset,
    $from.parent.content.size,
    undefined,
    "\n",
  );
  const note = noteQuery(before, after);
  if (linksNotes && note !== undefined) {
    return { kind: "note", query: note, from: from - note.length - 2 };
  }
  const command = commandQuery(before);
  if (command !== undefined) {
    return { kind: "command", query: command, from: from - command.length - 1 };
  }
  const mention = mentionQuery(before, before.length);
  if (mention !== undefined) {
    return { kind: "mention", query: mention, from: from - mention.length - 1 };
  }
  return null;
}
