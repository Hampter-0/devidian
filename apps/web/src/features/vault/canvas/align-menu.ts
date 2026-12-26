import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { shortcutLabel } from "../../../lib/shortcut-label.js";
import { ALIGNMENTS, type Alignment } from "./align.js";

const SIGNS: Record<string, string> = {
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
};

function keysOf(combo: string) {
  const [held, key = ""] = [combo.slice(0, combo.lastIndexOf("+")), combo.split("+").at(-1)];
  const sign = SIGNS[key] ?? key.toUpperCase();
  if (held === "ctrl+shift") {
    return shortcutLabel(`Shift ${sign}`);
  }
  if (held === "alt") {
    return `Alt ${sign}`;
  }
  return undefined;
}

export function alignMenu(onAlign: (to: Alignment) => void): DropdownMenuItem {
  return {
    label: "Align",
    items: ALIGNMENTS.map(({ to, label, keys }) => ({
      label,
      shortcut: keysOf(keys),
      separated: to === "top",
      onSelect: () => {
        onAlign(to);
      },
    })),
  };
}
