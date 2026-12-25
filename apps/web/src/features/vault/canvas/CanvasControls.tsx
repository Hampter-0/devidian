import { useReactFlow, useViewport } from "@xyflow/react";
import { ChevronDown, Download, Redo2, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { shortcutLabel } from "../../../lib/shortcut-label.js";
import { CanvasButton } from "./CanvasButton.js";
import type { CanvasActions } from "./use-canvas-actions.js";
import type { DrawingState } from "./use-drawing.js";
import { FIT } from "./use-fitted-view.js";

interface CanvasControlsProps {
  state: DrawingState;
  actions: CanvasActions;
  editable: boolean;
  comments: ReactNode;
  onExport: () => void;
  onHide: () => void;
  // Lets someone move around with one finger or the left button.
  onHand: () => void;
}

export function CanvasControls(props: CanvasControlsProps) {
  const { state, actions, editable, comments, onExport, onHide, onHand } = props;
  const flow = useReactFlow();
  const { zoom } = useViewport();
  const { nodes } = state.drawing;
  const chosen = nodes.filter(({ selected }) => selected);
  const items: DropdownMenuItem[] = [
    { label: "Zoom in", shortcut: shortcutLabel("+"), onSelect: () => void flow.zoomIn() },
    { label: "Zoom out", shortcut: shortcutLabel("-"), onSelect: () => void flow.zoomOut() },
    { label: "Zoom to 100%", shortcut: shortcutLabel("0"), onSelect: () => void flow.zoomTo(1) },
    {
      label: "Show everything",
      shortcut: "Shift 1",
      separated: true,
      onSelect: () => void flow.fitView(FIT),
    },
  ];
  if (chosen.length > 0) {
    items.push({
      label: "Show the selection",
      shortcut: "Shift 2",
      onSelect: () => void flow.fitView({ ...FIT, nodes: chosen }),
    });
  }
  if (editable) {
    items.push({ label: "Move around", shortcut: "H", separated: true, onSelect: onHand });
  }
  items.push({ label: "Hide the bars", shortcut: shortcutLabel("\\"), onSelect: onHide });

  return (
    <div className="flex rounded-lg border border-border bg-panel p-0.5 shadow-lg shadow-black/30">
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
          { label: "Download as PNG", onSelect: () => void actions.savePicture({ type: "png" }) },
          { label: "Download as SVG", onSelect: () => void actions.savePicture({ type: "svg" }) },
          { label: "Download as PDF", onSelect: () => void actions.savePicture({ type: "pdf" }) },
          { label: "More options…", separated: true, onSelect: onExport },
        ]}
        trigger={
          <CanvasButton label="Download" disabled={nodes.length === 0}>
            <Download />
          </CanvasButton>
        }
      />
      {comments}
      <DropdownMenu
        align="end"
        items={items}
        trigger={
          <CanvasButton label="Zoom" className="w-auto gap-1 px-2 text-sm">
            {Math.round(zoom * 100)}%
            <ChevronDown className="size-3! text-text-muted" />
          </CanvasButton>
        }
      />
    </div>
  );
}
