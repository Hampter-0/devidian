import type { Canvas } from "@devidian/shared";
import {
  Background,
  ConnectionLineType,
  ConnectionMode,
  Position,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useReactFlow,
  type FinalConnectionState,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { useId, useMemo, useRef, useState } from "react";
import { showProblem } from "../../../components/ui/toasts.js";
import { CanvasContext } from "./canvas-context.js";
import { GRID, type FlowEdge, type FlowNode } from "./canvas-model.js";
import { CanvasControls } from "./CanvasControls.js";
import { CanvasToolbar, type CanvasMode } from "./CanvasToolbar.js";
import { CodeNode } from "./CodeNode.js";
import { nextShape, pointOf, sizeOfNew } from "./drop-place.js";
import { EdgeMarkers } from "./EdgeMarkers.js";
import { exportImage } from "./export-image.js";
import { GroupNode } from "./GroupNode.js";
import { LineEdge } from "./LineEdge.js";
import type { NewNode } from "./new-items.js";
import { SelectionBar } from "./SelectionBar.js";
import { ShapeNode } from "./ShapeNode.js";
import { TableDialog } from "./TableDialog.js";
import { TableNode } from "./TableNode.js";
import { TextNode } from "./TextNode.js";
import { useCanvasKeys } from "./use-canvas-keys.js";
import { useDrawing } from "./use-drawing.js";
import { useFittedView } from "./use-fitted-view.js";

const NODE_TYPES = {
  shape: ShapeNode,
  text: TextNode,
  group: GroupNode,
  table: TableNode,
  code: CodeNode,
};
const EDGE_TYPES = { line: LineEdge };

interface CanvasEditorProps {
  // What to start with; from then on the canvas keeps its own.
  canvas: Canvas;
  // Names the pictures you download.
  title: string;
  editable: boolean;
  // Inside the text of a note, where scrolling has to go on.
  embedded?: boolean;
  onChange: (canvas: string) => void;
}

function startMode(): CanvasMode {
  if (window.matchMedia("(pointer: coarse)").matches) {
    return "move";
  }
  return "select";
}

function Editor({ canvas, title, editable, embedded = false, onChange }: CanvasEditorProps) {
  const root = useRef<HTMLDivElement>(null);
  const dragged = useRef<NewNode>(undefined);
  const flow = useReactFlow<FlowNode, FlowEdge>();
  const state = useDrawing(canvas, onChange);
  const { drawing, changeNodes, changeEdges } = state;
  const [mode, setMode] = useState(startMode);
  const [editing, setEditing] = useState<string>();
  const markers = useId();
  const context = useMemo(
    () => ({ editable, editing, setEditing, changeNodes, changeEdges, markers }),
    [editable, editing, changeNodes, changeEdges, markers],
  );

  const looksAround = useFittedView({ root, changed: state.canUndo, embedded });
  const keys = useCanvasKeys({ state, editable, onEdit: setEditing });
  const selecting = editable && mode === "select";
  const table = drawing.nodes.find(({ id }) => id === editing)?.data.item;

  function put(item: NewNode, at: { x: number; y: number }) {
    const id = state.add(item, at);
    setMode("select");
    if (item.kind !== "group") {
      setEditing(id);
    }
  }

  function addInMiddle(item: NewNode) {
    const box = root.current?.getBoundingClientRect();
    const middle = flow.screenToFlowPosition({
      x: (box?.left ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.top ?? 0) + (box?.height ?? 0) / 2,
    });
    const { width, height } = sizeOfNew(item);
    const at = { x: middle.x - width / 2, y: middle.y - height / 2 };
    const taken = () =>
      drawing.nodes.some(
        ({ position }) => Math.abs(position.x - at.x) < 10 && Math.abs(position.y - at.y) < 10,
      );
    while (taken()) {
      at.x += 2 * GRID;
      at.y += 2 * GRID;
    }
    put(item, at);
  }

  function handleConnectEnd(event: MouseEvent | TouchEvent, connection: FinalConnectionState) {
    const { fromNode, fromHandle, toNode } = connection;
    const from = drawing.nodes.find(({ id }) => id === fromNode?.id);
    if (!from || !fromHandle || toNode || connection.isValid) {
      return;
    }
    const at = flow.screenToFlowPosition(pointOf(event));
    const next = nextShape(from, fromHandle.position, at);
    const id = state.add(next.shape, next.place);
    state.connect({
      source: from.id,
      sourceHandle: fromHandle.id ?? Position.Right,
      target: id,
      targetHandle: next.side,
    });
    setEditing(id);
  }

  async function handleExport(type: "png" | "svg") {
    try {
      if (root.current) {
        await exportImage(root.current, drawing.nodes, title, type);
      }
    } catch {
      showProblem("Could not make the picture");
    }
  }

  return (
    <CanvasContext.Provider value={context}>
      <div
        ref={root}
        role="group"
        aria-label={`Canvas of ${title}`}
        tabIndex={-1}
        className="relative size-full overflow-hidden outline-none"
        {...keys}
        onPointerDown={({ target }) => {
          // So the keys work after a click, but not away from what is being typed.
          if (target instanceof Element && !target.closest("textarea, input, button")) {
            root.current?.focus({ preventScroll: true });
          }
        }}
        onDragOver={(event) => {
          if (dragged.current) {
            event.preventDefault();
          }
        }}
        onDrop={(event) => {
          const item = dragged.current;
          dragged.current = undefined;
          if (item) {
            event.preventDefault();
            const { x, y } = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
            const { width, height } = sizeOfNew(item);
            put(item, { x: x - width / 2, y: y - height / 2 });
          }
        }}
      >
        <EdgeMarkers />
        <ReactFlow<FlowNode, FlowEdge>
          nodes={drawing.nodes}
          edges={drawing.edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={state.onNodesChange}
          onEdgesChange={state.onEdgesChange}
          onConnect={state.connect}
          onConnectEnd={handleConnectEnd}
          onReconnect={state.reconnect}
          onNodeDragStop={(_event, _node, moved) => {
            state.dropped(moved.map(({ id }) => id));
          }}
          onSelectionDragStop={(_event, moved) => {
            state.dropped(moved.map(({ id }) => id));
          }}
          onNodeDoubleClick={(_event, { id }) => {
            if (editable) {
              setEditing(id);
            }
          }}
          onEdgeDoubleClick={(_event, { id }) => {
            if (editable) {
              setEditing(id);
            }
          }}
          onMoveStart={(event) => {
            // Without an event it is the canvas that moves the view.
            if (event) {
              looksAround();
            }
          }}
          nodesDraggable={editable}
          nodesConnectable={editable}
          edgesReconnectable={editable}
          elementsSelectable={editable}
          nodesFocusable={editable}
          edgesFocusable={editable}
          connectionMode={ConnectionMode.Loose}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionRadius={24}
          snapToGrid
          snapGrid={[GRID, GRID]}
          deleteKeyCode={null}
          selectionOnDrag={selecting}
          selectionMode={SelectionMode.Partial}
          panOnDrag={!selecting || [1, 2]}
          panOnScroll={!embedded}
          zoomOnScroll={!embedded}
          preventScrolling={!embedded}
          zoomOnDoubleClick={false}
          minZoom={0.1}
          maxZoom={3}
          proOptions={{ hideAttribution: embedded }}
          className="bg-bg [--xy-background-color:transparent]"
        >
          <Background gap={2 * GRID} color="#3a3a3a" />
        </ReactFlow>
        {drawing.nodes.length === 0 && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-text-muted">
            {editable && "Pick something from the bar below to start drawing."}
            {!editable && "Nothing was drawn here yet."}
          </p>
        )}
        <div className="absolute top-3 right-3">
          <CanvasControls
            state={state}
            editable={editable}
            onExport={(type) => void handleExport(type)}
          />
        </div>
        {editable && (
          <>
            <div className="absolute top-3 right-16 left-3 flex justify-center pointer-events-none *:pointer-events-auto">
              <SelectionBar state={state} onEdit={setEditing} />
            </div>
            <div className="absolute right-3 bottom-3 left-3 flex justify-center pointer-events-none *:pointer-events-auto">
              <CanvasToolbar
                mode={mode}
                onMode={setMode}
                onAdd={addInMiddle}
                onDrag={(item) => {
                  dragged.current = item;
                }}
              />
            </div>
          </>
        )}
        {table?.kind === "table" && (
          <TableDialog
            name={table.text}
            columns={table.columns}
            onClose={() => {
              setEditing(undefined);
            }}
            onSave={(text, columns) => {
              setEditing(undefined);
              changeNodes([table.id], (before) => {
                if (before.kind !== "table") {
                  return before;
                }
                return { ...before, text, columns };
              });
              state.keepSides(
                table.id,
                columns.map(({ id }) => id),
              );
            }}
          />
        )}
      </div>
    </CanvasContext.Provider>
  );
}

export function CanvasEditor(props: CanvasEditorProps) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}
