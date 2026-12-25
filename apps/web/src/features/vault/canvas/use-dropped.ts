import { useReactFlow } from "@xyflow/react";
import { useRef, type DragEvent } from "react";
import type { InsertItem } from "./insert-items.js";
import type { CanvasActions } from "./use-canvas-actions.js";

interface DroppedInput {
  actions: CanvasActions;
  editable: boolean;
}

// Something from the menu, or a picture from the computer.
export function useDropped({ actions, editable }: DroppedInput) {
  // What is being dragged out of the insert menu.
  const dragged = useRef<InsertItem>(undefined);
  const flow = useReactFlow();
  const startDrag = (item: InsertItem) => {
    dragged.current = item;
  };
  if (!editable) {
    return { startDrag, handlers: {} };
  }
  const handlers = {
    onDragOver: (event: DragEvent) => {
      if (dragged.current || event.dataTransfer.types.includes("Files")) {
        event.preventDefault();
      }
    },
    onDrop: (event: DragEvent) => {
      const at = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const item = dragged.current?.make?.();
      dragged.current = undefined;
      if (item) {
        event.preventDefault();
        actions.putAround(item, at);
        return;
      }
      if (event.dataTransfer.files.length > 0) {
        event.preventDefault();
        actions.addImages([...event.dataTransfer.files], at);
      }
    },
  };
  return { startDrag, handlers };
}
