import type { CanvasEdge } from "@devidian/shared";
import {
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  Position,
  type EdgeProps,
} from "@xyflow/react";
import { LOOSE } from "./canvas-lines.js";
import type { FlowEdge } from "./canvas-model.js";

type Ends = Pick<
  EdgeProps<FlowEdge>,
  | "sourceX"
  | "sourceY"
  | "sourcePosition"
  | "sourceHandleId"
  | "targetX"
  | "targetY"
  | "targetPosition"
  | "targetHandleId"
>;

const FLAT = 12;

// A loose end has no side, so it takes the one that gives the fewest corners.
function sidesOf(ends: Ends) {
  const dx = ends.targetX - ends.sourceX;
  const dy = ends.targetY - ends.sourceY;
  let { sourcePosition, targetPosition } = ends;
  if (ends.sourceHandleId === LOOSE) {
    sourcePosition = Position.Right;
    if (dx < 0) {
      sourcePosition = Position.Left;
    }
    if (Math.abs(dx) < FLAT) {
      sourcePosition = Position.Bottom;
    }
  }
  if (ends.targetHandleId !== LOOSE) {
    return { sourcePosition, targetPosition };
  }
  const upright = sourcePosition === Position.Top || sourcePosition === Position.Bottom;
  let across = !upright;
  if (Math.abs(dy) < FLAT) {
    across = false;
  }
  if (Math.abs(dx) < FLAT) {
    across = true;
  }
  if (across) {
    targetPosition = Position.Top;
    if (dy < 0) {
      targetPosition = Position.Bottom;
    }
  } else {
    targetPosition = Position.Left;
    if (dx < 0) {
      targetPosition = Position.Right;
    }
  }
  return { sourcePosition, targetPosition };
}

// The path of a line and the middle of it.
export function linePath(route: CanvasEdge["route"], ends: Ends) {
  if (route === "straight") {
    return getStraightPath(ends);
  }
  const all = { ...ends, ...sidesOf(ends) };
  if (route === "curve") {
    return getBezierPath(all);
  }
  return getSmoothStepPath({ ...all, borderRadius: 8, offset: 24 });
}
