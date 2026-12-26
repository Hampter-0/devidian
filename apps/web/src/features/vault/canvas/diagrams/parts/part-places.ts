import type { CanvasNode } from "@devidian/shared";
import { boundsOf, placeOf, type Drawing } from "../../canvas-model.js";
import { withoutPrefix } from "../../logos.js";
import type { Place } from "../../sketch-path.js";
import { definitionOf, mapCode } from "../edit/code-map.js";
import type { NewPart } from "../edit/edit-parts.js";
import { PART_TOOLS } from "./part-tools.js";
import type { PartsState } from "./use-parts.js";

// The line of the code that says what a part is, or the first that names it.
export function lineOfPart(item: CanvasNode | undefined, key: string) {
  if (item?.kind !== "diagram") {
    return undefined;
  }
  const map = mapCode(item.text, item.diagram);
  const at = definitionOf(map, key) ?? map.names.find(({ name }) => name === key);
  if (!at) {
    return undefined;
  }
  return item.text.slice(0, at.from).split("\n").length;
}

function iconPart(icon: string): NewPart {
  const name = withoutPrefix(icon).replaceAll("-", " ");
  return { name: name.charAt(0).toUpperCase() + name.slice(1), props: { icon } };
}

// What the tool that is picked puts down.
export function partOfTool({ active, tool, toolIcon }: PartsState): NewPart | undefined {
  if (tool === "icon" && toolIcon) {
    return iconPart(toolIcon);
  }
  const tools = (active && PART_TOOLS[active.diagram]) ?? [];
  return tools.find(({ id }) => id === tool)?.part;
}

// The upper right corner of what is selected.
export function placeToComment(drawing: Drawing, parts: PartsState): Place | undefined {
  const { nodes } = drawing;
  const chosen = nodes.filter(({ selected, type }) => selected && type !== "point");
  if (chosen.length === 0) {
    return undefined;
  }
  const area = parts.areaOf(parts.keys[0]);
  const [node] = chosen;
  if (area && node) {
    const { x, y } = placeOf(node, nodes);
    return { x: x + area.x + area.width, y: y + area.y };
  }
  const box = boundsOf(chosen, nodes);
  return { x: box.x + box.width, y: box.y };
}
