import { tagPlaces } from "@devidian/shared";
import { Extension, type Editor } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// The #tags a text can hold.
export interface TextTags {
  // To choose from while typing one, besides the ones in the text itself.
  known: string[];
  onOpen: (tag: string) => void;
}

interface TagsStorage {
  onOpen?: TextTags["onOpen"];
}

declare module "@tiptap/core" {
  interface Storage {
    tagNames: TagsStorage;
  }
}

export function setTextTags(editor: Editor, tags: TextTags | undefined) {
  if (!editor.isDestroyed) {
    editor.storage.tagNames.onOpen = tags?.onOpen;
  }
}

// Colours the #tags in a note and opens the one that is clicked.
export const TagNames = Extension.create<object, TagsStorage>({
  name: "tagNames",
  addStorage: () => ({ onOpen: undefined }),
  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        props: {
          decorations: ({ doc }) => {
            const found: Decoration[] = [];
            doc.descendants((node, position, parent) => {
              const isCode =
                parent?.type.name === "codeBlock" || node.marks.some((m) => m.type.name === "code");
              if (!node.text || isCode || !editor.storage.tagNames.onOpen) {
                return;
              }
              for (const { tag, from, to } of tagPlaces(node.text)) {
                found.push(Decoration.inline(position + from, position + to, { "data-tag": tag }));
              }
            });
            return DecorationSet.create(doc, found);
          },
          handleClick: (_view, _position, event) => {
            const tag = (event.target as Element).closest("[data-tag]")?.getAttribute("data-tag");
            const { onOpen } = editor.storage.tagNames;
            if (!tag || !onOpen) {
              return false;
            }
            onOpen(tag);
            return true;
          },
        },
      }),
    ];
  },
});
