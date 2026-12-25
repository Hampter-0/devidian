import { useReactFlow } from "@xyflow/react";
import { Download, Maximize, Minus, Plus, Redo2, Undo2 } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { CanvasButton } from "./CanvasButton.js";
import type { DrawingState } from "./use-drawing.js";
import { FIT } from "./use-fitted-view.js";

interface CanvasControlsProps {
  state: DrawingState;
  editable: boolean;
  onExport: (type: "png" | "svg") => void;
}

export function CanvasControls({ state, editable, onExport }: CanvasControlsProps) {
  const flow = useReactFlow();
  return (
    <div className="flex flex-col rounded-xl border border-border bg-panel shadow-lg shadow-black/30">
      <CanvasButton label="Zoom in" onClick={() => void flow.zoomIn()}>
        <Plus />
      </CanvasButton>
      <CanvasButton label="Zoom out" onClick={() => void flow.zoomOut()}>
        <Minus />
      </CanvasButton>
      <CanvasButton label="Show everything" onClick={() => void flow.fitView(FIT)}>
        <Maximize />
      </CanvasButton>
      {editable && (
        <>
          <CanvasButton label="Undo" disabled={!state.canUndo} onClick={state.undo}>
            <Undo2 />
          </CanvasButton>
          <CanvasButton label="Redo" disabled={!state.canRedo} onClick={state.redo}>
            <Redo2 />
          </CanvasButton>
        </>
      )}
      <DropdownMenu
        align="end"
        items={[
          {
            label: "Download as PNG",
            onSelect: () => {
              onExport("png");
            },
          },
          {
            label: "Download as SVG",
            onSelect: () => {
              onExport("svg");
            },
          },
        ]}
        trigger={
          <CanvasButton label="Download" disabled={state.drawing.nodes.length === 0}>
            <Download />
          </CanvasButton>
        }
      />
    </div>
  );
}
