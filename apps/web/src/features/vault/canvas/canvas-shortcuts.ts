import { shortcutLabel as ctrl } from "../../../lib/shortcut-label.js";

interface ShortcutGroup {
  title: string;
  shortcuts: { label: string; keys: string }[];
}

// What the list of shortcuts shows. The keys themselves are in use-canvas-commands.ts.
export function shortcutGroups(): ShortcutGroup[] {
  return [
    {
      title: "Tools",
      shortcuts: [
        { label: "Select", keys: "V or 1" },
        { label: "Rectangle", keys: "R or 2" },
        { label: "Ellipse", keys: "O or 3" },
        { label: "Arrow", keys: "A or 4" },
        { label: "Line", keys: "L or 5" },
        { label: "Draw", keys: "D or 6" },
        { label: "Text", keys: "T or 7" },
        { label: "Icon", keys: "I or 8" },
        { label: "Figure", keys: "F" },
        { label: "Insert", keys: "/" },
        { label: "Comment", keys: "C" },
        { label: "Comment on the selection", keys: ctrl("Shift M") },
      ],
    },
    {
      title: "View",
      shortcuts: [
        { label: "Move around", keys: "Space + drag" },
        { label: "Zoom", keys: `${ctrl("+")}, ${ctrl("-")}` },
        { label: "Zoom to 100%", keys: ctrl("0") },
        { label: "Show everything", keys: "Shift 1" },
        { label: "Show the selection", keys: "Shift 2" },
        { label: "Hide the bars", keys: ctrl("\\") },
        { label: "Show or hide the comments", keys: "Alt C" },
        { label: "Only the note", keys: "Alt 1" },
        { label: "The note and the canvas", keys: "Alt 2" },
        { label: "Only the canvas", keys: "Alt 3" },
        { label: "Keyboard shortcuts", keys: ctrl("/") },
      ],
    },
    {
      title: "Selecting",
      shortcuts: [
        { label: "Add to the selection", keys: "Shift + click" },
        { label: "Select one of a group", keys: ctrl("+ click") },
        { label: "Select all", keys: ctrl("A") },
        { label: "Go to the nearest", keys: "Alt + arrow" },
        { label: "Nothing", keys: "Esc" },
      ],
    },
    {
      title: "Changing",
      shortcuts: [
        { label: "Type in it", keys: "Enter" },
        { label: "Next shape", keys: "Tab" },
        { label: "Add a connected shape", keys: ctrl("+ arrow") },
        { label: "Move", keys: "Arrows" },
        { label: "Move further", keys: "Shift + arrow" },
        { label: "Move without snapping", keys: ctrl("+ drag") },
        { label: "Drag a copy", keys: "Alt + drag" },
        { label: "Bigger or smaller text", keys: ctrl("Shift >  <") },
        { label: "Delete", keys: "Del" },
        { label: "Undo", keys: ctrl("Z") },
        { label: "Redo", keys: ctrl("Shift Z") },
      ],
    },
    {
      title: "Together",
      shortcuts: [
        { label: "Duplicate", keys: ctrl("D") },
        { label: "Group", keys: ctrl("G") },
        { label: "Ungroup", keys: ctrl("Shift G") },
        { label: "Create figure", keys: "Shift F" },
        { label: "Remove figure", keys: ctrl("Shift F") },
        { label: "Fit figure to what is in it", keys: ctrl("Alt F") },
      ],
    },
    {
      title: "Lining up",
      shortcuts: [
        { label: "Align left", keys: ctrl("Shift ←") },
        { label: "Align right", keys: ctrl("Shift →") },
        { label: "Align top", keys: ctrl("Shift ↑") },
        { label: "Align bottom", keys: ctrl("Shift ↓") },
        { label: "Distribute horizontally", keys: "Alt H" },
        { label: "Distribute vertically", keys: "Alt V" },
      ],
    },
    {
      title: "In a diagram",
      shortcuts: [
        { label: "Oval, rectangle, diamond", keys: "O, R, D" },
        { label: "Activity, event, gateway", keys: "R, E, G" },
        { label: "Icon", keys: "I" },
        { label: "Arrow", keys: "A" },
        { label: "Group", keys: "G" },
        { label: "Pool, lane", keys: "P, L" },
        { label: "Group the selection", keys: ctrl("G") },
        { label: "Leave the diagram", keys: "Esc" },
      ],
    },
    {
      title: "Comments",
      shortcuts: [
        { label: "Send", keys: ctrl("Enter") },
        { label: "Resolve the thread", keys: "Alt R" },
        { label: "Delete the thread", keys: "Alt D" },
      ],
    },
    {
      title: "Order and copying",
      shortcuts: [
        { label: "Bring to front", keys: "]" },
        { label: "Bring forward", keys: ctrl("]") },
        { label: "Send backward", keys: ctrl("[") },
        { label: "Send to back", keys: "[" },
        { label: "Copy as PNG", keys: "Shift Alt C" },
        { label: "Copy link", keys: ctrl("Shift K") },
        { label: "Copy style", keys: ctrl("Alt C") },
        { label: "Paste style", keys: ctrl("Alt V") },
        { label: "Export", keys: ctrl("E") },
      ],
    },
  ];
}
