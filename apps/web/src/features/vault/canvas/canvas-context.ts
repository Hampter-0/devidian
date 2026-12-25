import type { CanvasEdge, CanvasNode } from "@devidian/shared";
import { createContext, useContext } from "react";

interface CanvasContextValue {
  editable: boolean;
  // More than one thing is selected, which then get a frame together.
  several: boolean;
  // The node or line whose words are being typed.
  editing: string | undefined;
  setEditing: (id: string | undefined) => void;
  changeNodes: (ids: string[], change: (item: CanvasNode) => CanvasNode) => void;
  changeEdges: (ids: string[], change: (item: CanvasEdge) => CanvasEdge) => void;
  // Takes something away that nobody typed anything in.
  drop: (id: string) => void;
  // Moves loose ends of lines; while it is busy nothing is saved.
  shift: (ids: string[], by: { x: number; y: number }, busy?: boolean) => void;
  // Tells the arrowheads of canvases on one page apart.
  markers: string;
}

export const CanvasContext = createContext<CanvasContextValue | null>(null);

export function useCanvasContext() {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error("The parts of a canvas need the canvas around them");
  }
  return context;
}
