import { useReactFlow } from "@xyflow/react";
import type { RefObject } from "react";
import { elementUnder, isUnderMenu } from "./page-spots.js";
import { useTellMouse } from "./use-tell-mouse.js";

// Tells the others where you point on a board, in the measure of the board.
export function useTellBoardPointer(
  place: string | undefined,
  board: RefObject<HTMLElement | null>,
) {
  const { screenToFlowPosition } = useReactFlow();
  useTellMouse(place, (spot) => {
    const area = board.current;
    if (!area || !(elementUnder(area, spot) ?? isUnderMenu(area, spot))) {
      return null;
    }
    return screenToFlowPosition(spot);
  });
}
