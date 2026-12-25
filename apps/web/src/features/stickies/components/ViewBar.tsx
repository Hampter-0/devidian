import { useReactFlow } from "@xyflow/react";
import { Maximize, Minus, Plus, Redo2, Undo2 } from "lucide-react";
import type { BoardState } from "../board/use-board.js";
import { FIT } from "../board/use-board-camera.js";
import { BarButton } from "./BarButton.js";

export function ViewBar({ state }: { state: BoardState }) {
  const flow = useReactFlow();
  return (
    <div className="flex flex-col rounded-xl border border-border bg-panel shadow-lg shadow-black/30">
      <BarButton label="Zoom in" onClick={() => void flow.zoomIn()}>
        <Plus />
      </BarButton>
      <BarButton label="Zoom out" onClick={() => void flow.zoomOut()}>
        <Minus />
      </BarButton>
      <BarButton label="Show everything" onClick={() => void flow.fitView(FIT)}>
        <Maximize />
      </BarButton>
      <BarButton label="Undo" disabled={!state.canUndo} onClick={state.undo}>
        <Undo2 />
      </BarButton>
      <BarButton label="Redo" disabled={!state.canRedo} onClick={state.redo}>
        <Redo2 />
      </BarButton>
    </div>
  );
}
