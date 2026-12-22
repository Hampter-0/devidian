import type { Person } from "@devidian/shared";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { splitMentions } from "@devidian/shared";

// Holds the people a text can name; a transaction with this key as meta replaces them.
export const mentionPeople = new PluginKey<Person[]>("mentionPeople");

// Colours the people a text names while it is written.
export const MentionNames = Extension.create({
  name: "mentionNames",
  addProseMirrorPlugins: () => [
    new Plugin<Person[]>({
      key: mentionPeople,
      state: {
        init: () => [],
        apply: (transaction, people) =>
          (transaction.getMeta(mentionPeople) as Person[] | undefined) ?? people,
      },
      props: {
        decorations: (state) => {
          const people = mentionPeople.getState(state) ?? [];
          const found: Decoration[] = [];
          state.doc.descendants((node, position) => {
            let at = position;
            splitMentions(node.text ?? "", people).forEach((part, index) => {
              if (index % 2 === 1) {
                found.push(Decoration.inline(at, at + part.length, { "data-mention": "" }));
              }
              at += part.length;
            });
          });
          return DecorationSet.create(state.doc, found);
        },
      },
    }),
  ],
});
