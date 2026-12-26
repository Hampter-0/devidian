import type { ContextMenuGroups } from "../../../../../components/ui/ContextMenu.js";
import type { DropdownMenuItem } from "../../../../../components/ui/DropdownMenu.js";
import { shortcutLabel } from "../../../../../lib/shortcut-label.js";
import { alignMenu } from "../../align-menu.js";
import { SHAPE_NAMES } from "../../canvas-names.js";
import { copyPartStyle, hasStyle, partStyle } from "../../styles.js";
import type { CanvasActions } from "../../use-canvas-actions.js";
import { PART_SHAPES, shapeWord, TYPES } from "./part-names.js";
import type { PartsState } from "./use-parts.js";

interface PartMenuInput {
  parts: PartsState;
  actions: CanvasActions;
  onComment?: () => void;
}

function looksMenu({ active, parts, change }: PartsState): DropdownMenuItem[] {
  if (parts.length === 0 || parts.some(({ isGroup }) => isGroup)) {
    return [];
  }
  if (active?.diagram === "process") {
    return [
      {
        label: "Change type",
        items: Object.entries(TYPES).map(([type, label]) => ({
          label,
          onSelect: () => {
            change({ type });
          },
        })),
      },
    ];
  }
  return [
    {
      label: "Change shape",
      items: PART_SHAPES.map((shape) => ({
        label: SHAPE_NAMES[shape],
        onSelect: () => {
          change({ shape: shapeWord(shape) });
        },
      })),
    },
  ];
}

// What a right-click on parts of a diagram shows.
export function partMenu({ parts, actions, onComment }: PartMenuInput) {
  const { keys, parts: chosen } = parts;
  const [first] = chosen;
  const some = keys.length > 0;
  const paste: DropdownMenuItem = {
    label: "Paste",
    shortcut: shortcutLabel("V"),
    onSelect: () => void actions.paste(),
  };
  const all: DropdownMenuItem = {
    label: "Select all",
    shortcut: shortcutLabel("A"),
    onSelect: parts.pickAll,
  };
  const edit: DropdownMenuItem[] = [paste, all];
  if (some) {
    edit.unshift(
      { label: "Cut", shortcut: shortcutLabel("X"), onSelect: () => void actions.cut() },
      { label: "Copy", shortcut: shortcutLabel("C"), onSelect: () => void actions.copy() },
    );
    edit.splice(3, 0, {
      label: "Duplicate",
      shortcut: shortcutLabel("D"),
      onSelect: parts.duplicate,
    });
  }
  const copies: DropdownMenuItem[] = [
    { label: "Copy as PNG", onSelect: () => void actions.copyPicture("png") },
    { label: "Copy as SVG", onSelect: () => void actions.copyPicture("svg") },
  ];
  if (first) {
    copies.push({
      label: "Copy style",
      shortcut: shortcutLabel("Alt C"),
      separated: true,
      onSelect: () => {
        copyPartStyle(first.props);
      },
    });
  }
  if (first && hasStyle()) {
    copies.push({
      label: "Paste style",
      shortcut: shortcutLabel("Alt V"),
      onSelect: () => {
        parts.change(partStyle());
      },
    });
  }
  const more: DropdownMenuItem[] = [];
  if (onComment) {
    more.push({
      label: "Add comment",
      shortcut: shortcutLabel("Shift M"),
      onSelect: onComment,
    });
  }
  if (some) {
    more.push({
      label: "Group selection",
      shortcut: shortcutLabel("G"),
      onSelect: parts.group,
    });
  }
  if (keys.length > 1) {
    more.push(alignMenu(parts.align));
  }
  more.push(...looksMenu(parts));
  const copying: DropdownMenuItem = { label: "Copy/Paste as", items: copies };
  const selection: ContextMenuGroups = [
    edit,
    [copying],
    more,
    [{ label: "Delete", shortcut: "Del", danger: true, onSelect: parts.remove }],
  ].filter((group) => group.length > 0);
  return {
    more: [copying, ...more.map((item, index) => ({ ...item, separated: index === 0 }))],
    selection,
  };
}
