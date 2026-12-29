import { splitMentions, type Person } from "@devidian/shared";
import { Extension, type Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type DecorationAttrs } from "@tiptap/pm/view";
import { splitTaskRefs } from "./task-refs.js";

// The people a text can name, and the keys of the projects whose tasks it can.
interface Names {
  people: Person[];
  keys: string[];
}

const namesKey = new PluginKey<Names>("mentionNames");

export function setNames(editor: Editor, names: Names) {
  editor.view.dispatch(editor.state.tr.setMeta(namesKey, names));
}

// Decorates every odd part, which are the ones that name something.
function named(parts: string[], start: number, attributes: (part: string) => DecorationAttrs) {
  const found: Decoration[] = [];
  let at = start;
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      found.push(Decoration.inline(at, at + part.length, attributes(part)));
    }
    at += part.length;
  });
  return found;
}

function namesIn(doc: Node, { people, keys }: Names) {
  const found: Decoration[] = [];
  doc.descendants((node, position, parent) => {
    const { text } = node;
    const isPlain = !node.marks.some(({ type }) => type.name === "code" || type.name === "link");
    if (!text || !isPlain || parent?.type.name === "codeBlock") {
      return;
    }
    const personOf = (part: string) => people.find(({ name }) => part === `@${name}`)?.id ?? "";
    found.push(
      ...named(splitMentions(text, people), position, (part) => ({
        "data-mention": "",
        "data-person": personOf(part),
      })),
      ...named(splitTaskRefs(text, keys), position, () => ({ "data-mention": "" })),
    );
  });
  return DecorationSet.create(doc, found);
}

// Colours the people and tasks a text names while it is written.
export const MentionNames = Extension.create({
  name: "mentionNames",
  addProseMirrorPlugins: () => [
    new Plugin<Names>({
      key: namesKey,
      state: {
        init: () => ({ people: [], keys: [] }),
        apply: (transaction, names) =>
          (transaction.getMeta(namesKey) as Names | undefined) ?? names,
      },
      props: {
        decorations: (state) => {
          const names = namesKey.getState(state);
          return names && namesIn(state.doc, names);
        },
      },
    }),
  ],
});
