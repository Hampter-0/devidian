import type { ContextMenuGroups } from "../../../components/ui/ContextMenu.js";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { shortcutLabel } from "../../../lib/shortcut-label.js";
import { figureName } from "../note-view.js";
import { alignMenu } from "./align-menu.js";
import { alignable } from "./canvas-moves.js";
import { copyStyle, hasStyle } from "./styles.js";
import { canBundle, canUnbundle } from "./canvas-bundles.js";
import { withKind } from "./canvas-changes.js";
import { canGroup } from "./canvas-groups.js";
import { SHAPE_NAMES, SHAPES } from "./canvas-names.js";
import type { ExportPart } from "./ExportDialog.js";
import type { CanvasActions } from "./use-canvas-actions.js";
import type { DrawingState } from "./use-drawing.js";

export interface CanvasMenu {
  // For the button in the bar of what is selected.
  more: DropdownMenuItem[];
  // For a right-click, and what that shows on an empty place.
  selection: ContextMenuGroups;
  empty: ContextMenuGroups;
}

type Item = DropdownMenuItem & { shown?: boolean };

const shownOnly = (items: Item[]): DropdownMenuItem[] =>
  items.filter(({ shown }) => shown !== false);

interface MenuInput {
  state: DrawingState;
  actions: CanvasActions;
  onExport: (part: ExportPart) => void;
  // Left out when someone can't say anything.
  onComment?: () => void;
}

export function canvasMenu({ state, actions, onExport, onComment }: MenuInput): CanvasMenu {
  const { drawing } = state;
  const chosen = drawing.nodes.filter(({ selected }) => selected);
  const has = (kind: string) => chosen.some(({ type }) => type === kind);

  const order: DropdownMenuItem = {
    label: "Change order",
    items: [
      { label: "Bring to front", shortcut: "]", to: "front" as const },
      { label: "Bring forward", shortcut: shortcutLabel("]"), to: "forward" as const },
      { label: "Send backward", shortcut: shortcutLabel("["), to: "backward" as const },
      { label: "Send to back", shortcut: "[", to: "back" as const },
    ].map(({ to, ...item }) => ({
      ...item,
      onSelect: () => {
        state.reorder(to);
      },
    })),
  };
  const shapes: Item = {
    label: "Change shape",
    shown: has("shape"),
    items: SHAPES.map((shape) => ({
      label: SHAPE_NAMES[shape],
      onSelect: () => {
        state.changeNodes(
          chosen.map(({ id }) => id),
          (item) => withKind(item, shape),
        );
      },
    })),
  };
  const [single] = chosen;
  const links: DropdownMenuItem[] = [];
  if (single && chosen.length === 1) {
    links.push({
      label: "Copy link",
      shortcut: shortcutLabel("Shift K"),
      onSelect: () => void actions.copyLink(single.id),
    });
  }
  if (single && chosen.length === 1 && figureName(single.data.item.text) && has("group")) {
    links.push({
      label: "Figure for a note",
      onSelect: () => void actions.copyEmbed(single.data.item.text),
    });
  }
  const styles: DropdownMenuItem[] = [
    {
      label: "Copy style",
      shortcut: shortcutLabel("Alt C"),
      separated: true,
      onSelect: () => {
        copyStyle(drawing);
      },
    },
  ];
  if (hasStyle()) {
    styles.push({
      label: "Paste style",
      shortcut: shortcutLabel("Alt V"),
      onSelect: state.pasteStyle,
    });
  }
  const pictures: DropdownMenuItem[] = [
    {
      label: "Copy/Paste as",
      items: [
        {
          label: "Copy as PNG",
          shortcut: "Shift Alt C",
          onSelect: () => void actions.copyPicture("png"),
        },
        { label: "Copy as SVG", onSelect: () => void actions.copyPicture("svg") },
        ...links,
        ...styles,
      ],
    },
    {
      label: "Export selection",
      items: [
        {
          label: "PNG",
          onSelect: () => void actions.savePicture({ type: "png", onlyChosen: true }),
        },
        {
          label: "SVG",
          onSelect: () => void actions.savePicture({ type: "svg", onlyChosen: true }),
        },
        {
          label: "PDF",
          onSelect: () => void actions.savePicture({ type: "pdf", onlyChosen: true }),
        },
        {
          label: "More options…",
          onSelect: () => {
            onExport("selection");
          },
        },
      ],
    },
  ];
  const together = shownOnly([
    {
      label: "Add comment",
      shortcut: shortcutLabel("Shift M"),
      shown: onComment !== undefined,
      onSelect: onComment,
    },
    {
      label: "Group",
      shortcut: shortcutLabel("G"),
      shown: canBundle(drawing),
      onSelect: state.bundle,
    },
    {
      label: "Ungroup",
      shortcut: shortcutLabel("Shift G"),
      shown: canUnbundle(drawing),
      onSelect: state.unbundle,
    },
    { ...alignMenu(state.align), shown: alignable(drawing).length > 1 },
    {
      label: "Create figure",
      shortcut: "Shift F",
      shown: canGroup(drawing),
      onSelect: state.group,
    },
    {
      label: "Fit figure to what is in it",
      shortcut: shortcutLabel("Alt F"),
      shown: has("group"),
      onSelect: state.fit,
    },
    {
      label: "Remove figure",
      shortcut: shortcutLabel("Shift F"),
      shown: has("group"),
      onSelect: state.ungroup,
    },
  ]);
  const paste: DropdownMenuItem = {
    label: "Paste",
    shortcut: shortcutLabel("V"),
    onSelect: () => void actions.paste(),
  };
  const all: DropdownMenuItem = {
    label: "Select all",
    shortcut: shortcutLabel("A"),
    onSelect: state.selectAll,
  };
  const looks = shownOnly([order, shapes]);
  const [firstLook, ...otherLooks] = looks;
  const more = [...pictures];
  together.forEach((item, index) => {
    more.push({ ...item, separated: index === 0 });
  });
  if (firstLook) {
    more.push({ ...firstLook, separated: true }, ...otherLooks);
  }
  const selection = [
    [
      { label: "Cut", shortcut: shortcutLabel("X"), onSelect: () => void actions.cut() },
      { label: "Copy", shortcut: shortcutLabel("C"), onSelect: () => void actions.copy() },
      paste,
      { label: "Duplicate", shortcut: shortcutLabel("D"), onSelect: state.duplicate },
      all,
    ],
    pictures,
    together,
    looks,
    [{ label: "Delete", shortcut: "Del", danger: true, onSelect: state.remove }],
  ].filter((group) => group.length > 0);
  return { more, selection, empty: [[paste, all]] };
}
