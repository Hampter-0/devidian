import { getSchema } from "@tiptap/core";
import { Collaboration } from "@tiptap/extension-collaboration";
import { CollaborationCaret } from "@tiptap/extension-collaboration-caret";
import type { Transaction } from "@tiptap/pm/state";
import { prosemirrorJSONToYXmlFragment, ySyncPluginKey } from "@tiptap/y-tiptap";
import type { Doc } from "yjs";
import type { SharedDoc } from "../../../lib/live/shared-doc.js";
import { textColorFor } from "../../../lib/text-color.js";
import { RICH_TEXT } from "./extensions.js";
import { parseMarkdown } from "./markdown.js";

const FIELD = "text";

export interface Writer {
  name: string;
  color: string;
}

// Puts a saved text in a document people write in together.
export function seedText(doc: Doc, markdown: string) {
  const content = parseMarkdown(markdown, { embeds: true });
  prosemirrorJSONToYXmlFragment(getSchema(RICH_TEXT), content, doc.getXmlFragment(FIELD));
}

// Undoing goes through the document as well, but is done here.
export function isFromElsewhere(transaction: Transaction) {
  const change = transaction.getMeta(ySyncPluginKey) as
    { isChangeOrigin?: boolean; isUndoRedoOperation?: boolean } | undefined;
  return change?.isChangeOrigin === true && !change.isUndoRedoOperation;
}

function caretOf({ name = "Someone", color = "#7c5cff" }: Partial<Writer>) {
  const caret = document.createElement("span");
  caret.className = "text-caret";
  caret.style.borderColor = color;
  const label = document.createElement("span");
  label.className = "text-caret-name";
  label.style.backgroundColor = color;
  label.style.color = textColorFor(color);
  label.textContent = name;
  caret.append(label);
  return caret;
}

// What a text can hold, with the changes and cursors of others in it.
export function sharedExtensions({ doc, awareness }: SharedDoc, writer: Writer) {
  return [
    // Undoing here only undoes your own changes, which the document keeps track of.
    ...RICH_TEXT.map((extension) => {
      if (extension.name === "starterKit") {
        return extension.configure({ undoRedo: false });
      }
      return extension;
    }),
    Collaboration.configure({ document: doc, field: FIELD }),
    CollaborationCaret.configure({ provider: { awareness }, user: writer, render: caretOf }),
  ];
}
