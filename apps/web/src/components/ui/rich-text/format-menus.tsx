import type { ChainedCommands, Editor } from "@tiptap/core";
import type { DropdownMenuItem } from "../DropdownMenu.js";
import { BLOCKS, LISTS } from "./commands.js";

export const LEVELS = [1, 2, 3] as const;
const STYLE_NAMES = ["Normal text", "Large heading", "Medium heading", "Small heading"];

export function styleName(level: number) {
  return STYLE_NAMES[level] ?? "Normal text";
}

type Step = (chain: ChainedCommands) => ChainedCommands;

function run(editor: Editor, step: Step) {
  return () => {
    step(editor.chain().focus()).run();
  };
}

export function styleItems(editor: Editor, level: number): DropdownMenuItem[] {
  return [
    {
      label: styleName(0),
      checked: level === 0,
      onSelect: run(editor, (chain) => chain.setParagraph()),
    },
    ...LEVELS.map((item) => ({
      label: styleName(item),
      checked: level === item,
      onSelect: run(editor, (chain) => chain.setHeading({ level: item })),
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
    .map(({ label, icon, run: apply }) => ({
      label,
      icon,
      onSelect: run(editor, (chain) => apply?.(chain) ?? chain),
    }));
  if (!inTable) {
    return blocks;
  }
  const steps = TABLE_STEPS.map(([label, step], index) => ({
    label,
    separated: index === 0,
    danger: label === "Delete table",
    onSelect: run(editor, step),
  }));
  return [...blocks, ...steps];
}
