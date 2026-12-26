import { useContext, useState, type MouseEvent, type PointerEvent } from "react";
import { useCanvasContext } from "../../canvas-context.js";
import { hasParts } from "./part-tools.js";
import { PartsContext } from "./parts-context.js";

interface PickingInput {
  id: string;
  diagram: Parameters<typeof hasParts>[0];
}

function under(target: EventTarget, name: "data-part" | "data-line") {
  if (!(target instanceof Element)) {
    return undefined;
  }
  return target.closest(`[${name}]`)?.getAttribute(name) ?? undefined;
}

const listOf = (one: string | undefined) => {
  if (one === undefined) {
    return [];
  }
  return [one];
};

// Which parts of a diagram are selected, and how a click changes that.
export function usePicking({ id, diagram }: PickingInput) {
  const { editable } = useCanvasContext();
  const parts = useContext(PartsContext);
  const [hovered, setHovered] = useState<string>();
  if (!editable || !parts || !hasParts(diagram)) {
    return undefined;
  }
  const active = parts.active?.id === id;
  const chosen = new Set<string>();
  if (active) {
    [...parts.keys, ...parts.lineIds].forEach((key) => chosen.add(key));
  }

  function pick(event: MouseEvent, more: boolean) {
    const { target } = event;
    if (!parts || (target instanceof Element && target.closest("a, button"))) {
      return;
    }
    const line = under(target, "data-line");
    const part = under(target, "data-part");
    if (line === undefined && part === undefined) {
      parts.pickNone();
      return;
    }
    if (more && active) {
      // The canvas would take the whole diagram out of the selection.
      event.stopPropagation();
      parts.pickMore(id, part, line);
      return;
    }
    parts.pick(id, listOf(part), listOf(line));
  }

  return {
    parts,
    active,
    chosen,
    // The one that is selected, when that is all there is.
    only: [...chosen].find(() => chosen.size === 1),
    hovered,
    handlers: {
      onClick: (event: MouseEvent) => {
        pick(event, event.shiftKey);
      },
      onContextMenu: (event: MouseEvent) => {
        const key = under(event.target, "data-line") ?? under(event.target, "data-part") ?? "";
        if (!chosen.has(key)) {
          pick(event, false);
        }
      },
      onPointerOver: ({ target }: PointerEvent) => {
        setHovered(under(target, "data-part"));
      },
      onPointerLeave: () => {
        setHovered(undefined);
      },
    },
  };
}
