import { noteLinks } from "@devidian/shared";
import { Extension, type Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// What a text can link to with [[a title]].
export interface LinkedNotes {
  titles: string[];
  vaultId?: string;
  // Also for a title without a note yet.
  onOpen: (title: string) => void;
}

interface NotesStorage {
  onOpen?: LinkedNotes["onOpen"];
}

declare module "@tiptap/core" {
  interface Storage {
    noteNames: NotesStorage;
  }
}

const titlesKey = new PluginKey<Set<string>>("noteNames");

function attributes(title: string, titles: Set<string>, canMake: boolean): Record<string, string> {
  if (titles.has(title.toLowerCase())) {
    return { "data-note-link": title };
  }
  if (!canMake) {
    return { "data-note-link": title, "data-missing": "" };
  }
  return { "data-note-link": title, "data-missing": "", title: "Click to make this note" };
}

function linksIn(doc: Node, titles: Set<string>, canMake: boolean) {
  const found: Decoration[] = [];
  doc.descendants((node, position, parent) => {
    const isCode =
      parent?.type.name === "codeBlock" || node.marks.some((m) => m.type.name === "code");
    if (!node.text || isCode) {
      return;
    }
    for (const { target, from, to } of noteLinks(node.text)) {
      const [start, end] = [position + from, position + to];
      found.push(
        Decoration.inline(start, end, attributes(target, titles, canMake)),
        Decoration.inline(start, start + 2, { "data-bracket": "" }),
        Decoration.inline(end - 2, end, { "data-bracket": "" }),
      );
    }
  });
  return DecorationSet.create(doc, found);
}

export function setLinkedNotes(editor: Editor, notes: LinkedNotes | undefined) {
  if (editor.isDestroyed) {
    return;
  }
  editor.storage.noteNames.onOpen = notes?.onOpen;
}

export function setNoteTitles(editor: Editor, titles: string[]) {
  const lower = new Set(titles.map((title) => title.toLowerCase()));
  editor.view.dispatch(editor.state.tr.setMeta(titlesKey, lower));
}

// Colours the [[links]] in a note and opens the one that is clicked.
export const NoteNames = Extension.create<object, NotesStorage>({
  name: "noteNames",
  addStorage: () => ({ onOpen: undefined }),
  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin<Set<string>>({
        key: titlesKey,
        state: {
          init: () => new Set(),
          apply: (transaction, titles) =>
            (transaction.getMeta(titlesKey) as Set<string> | undefined) ?? titles,
        },
        props: {
          decorations: (state) => {
            if (!editor.storage.noteNames.onOpen) {
              return DecorationSet.empty;
            }
            return linksIn(state.doc, titlesKey.getState(state) ?? new Set(), editor.isEditable);
          },
          handleClick: (_view, _position, event) => {
            const link = (event.target as Element).closest("[data-note-link]");
            const title = link?.getAttribute("data-note-link");
            const { onOpen } = editor.storage.noteNames;
            if (!title || !onOpen) {
              return false;
            }
            onOpen(title);
            return true;
          },
        },
      }),
    ];
  },
});
