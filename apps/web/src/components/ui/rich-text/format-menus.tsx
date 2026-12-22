import type { ChainedCommands, Editor } from "@tiptap/core";
import type { DropdownMenuItem } from "../DropdownMenu.js";
import { BLOCKS, LISTS } from "./commands.js";

export const LEVELS = [1, 2, 3] as const;
const STYLE_NAMES = ["Normal text", "Large heading", "Medium heading", "Small heading"];

export function styleName(level: number) {
  return STYLE_NAMES[level] ?? "Normal text";
}

type Step = (chain: ChainedCommands) => ChainedCommands;

// A menu gives the focus back to its button first, so the text gets it a moment later.
function after(editor: Editor, step: Step) {
  return () => {
    setTimeout(() => {
      step(editor.chain().focus()).run();
    });
  };
}

export function styleItems(editor: Editor, level: number): DropdownMenuItem[] {
  return [
    {
      label: styleName(0),
      checked: level === 0,
      onSelect: after(editor, (chain) => chain.setParagraph()),
    },
    ...LEVELS.map((item) => ({
      label: styleName(item),
      checked: level === item,
      onSelect: after(editor, (chain) => chain.setHeading({ level: item })),
    })),
  ];
}

const TABLE_STEPS: [string, Step][] = [
  ["Add row below", (chain) => chain.addRowAfter()],
  ["Add column right", (chain) => chain.addColumnAfter()],
  ["Delete row", (chain) => chain.deleteRow()],
  ["Delete column", (chain) => chain.deleteColumn()],
  ["Delete table", (chain) => chain.deleteTable()],
];

export function moreItems(editor: Editor, inTable: boolean): DropdownMenuItem[] {
  const blocks = [...LISTS, ...BLOCKS]
    .filter(({ label }) => label !== "Quote" && !(inTable && label === "Table"))
    .map(({ label, icon, run }) => ({
      label,
      icon,
      onSelect: after(editor, (chain) => run?.(chain) ?? chain),
    }));
  if (!inTable) {
    return blocks;
  }
  const steps = TABLE_STEPS.map(([label, step], index) => ({
    label,
    separated: index === 0,
    danger: label === "Delete table",
    onSelect: after(editor, step),
  }));
  return [...blocks, ...steps];
}
