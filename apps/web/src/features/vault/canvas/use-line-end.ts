import { useReactFlow, type InternalNode } from "@xyflow/react";
import type { LineEnd } from "./canvas-lines.js";
import type { FlowEdge, FlowNode } from "./canvas-model.js";
import type { Place } from "./sketch-path.js";

const NEAR = 28;

interface Side {
  end: LineEnd;
  at: Place;
  away: number;
}

// How far each side of something is, as long as the place is on it or close by.
function sidesNear(
  { id, type, measured, internals }: InternalNode<FlowNode>,
  place: Place,
  near: number,
) {
  const { positionAbsolute: from, handleBounds } = internals;
  const within =
    type !== "group" &&
    place.x > from.x &&
    place.y > from.y &&
    place.x < from.x + (measured.width ?? 0) &&
    place.y < from.y + (measured.height ?? 0);
  const sides = (handleBounds?.source ?? []).map((handle): Side => {
    const at = { x: from.x + handle.x, y: from.y + handle.y };
    const away = Math.hypot(at.x - place.x, at.y - place.y);
    return { end: { node: id, side: handle.id ?? handle.position }, at, away };
  });
  if (within) {
    // Anywhere on a shape goes before the side of one next to it.
    return sides.map((side) => ({ ...side, away: side.away / 1000 }));
  }
  return sides.filter(({ away }) => away < near);
}

// The side of something close to a place, or else the place itself.
export function useLineEnd() {
  const { getNodes, getInternalNode, getZoom } = useReactFlow<FlowNode, FlowEdge>();
  return (place: Place, free: boolean): { end: LineEnd; at: Place } => {
    if (free) {
      return { end: place, at: place };
    }
    const sides = getNodes()
      .filter(({ type }) => type !== "point")
      .flatMap(({ id }) => {
        const node = getInternalNode(id);
        if (!node) {
          return [];
        }
        return sidesNear(node, place, NEAR / getZoom());
      });
    const [best] = sides.sort((a, b) => a.away - b.away);
    return best ?? { end: place, at: place };
  };
}
