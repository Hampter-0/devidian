import {
  Background,
  ConnectionLineType,
  ConnectionMode,
  Position,
  ReactFlow,
  SelectionMode,
  useReactFlow,
  type FinalConnectionState,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { useRef, useState, type ReactNode } from "react";
import { GRID, type FlowEdge, type FlowNode } from "./canvas-model.js";
import { CodeNode } from "./CodeNode.js";
import { DeviceNode } from "./DeviceNode.js";
import { nextShape, pointOf } from "./drop-place.js";
import { DiagramNode } from "./diagrams/DiagramNode.js";
import { GroupNode } from "./GroupNode.js";
import { IconNode } from "./IconNode.js";
import { ImageNode } from "./ImageNode.js";
import { LineEdge } from "./LineEdge.js";
import { PointNode } from "./PointNode.js";
import { ShapeNode } from "./ShapeNode.js";
import { SketchNode } from "./SketchNode.js";
import { TableNode } from "./TableNode.js";
import { TextNode } from "./TextNode.js";
import type { DrawingState } from "./use-drawing.js";

const NODE_TYPES = {
  shape: ShapeNode,
  text: TextNode,
  icon: IconNode,
  device: DeviceNode,
  image: ImageNode,
  sketch: SketchNode,
  point: PointNode,
  group: GroupNode,
  table: TableNode,
  code: CodeNode,
  diagram: DiagramNode,
};
const EDGE_TYPES = { line: LineEdge };

interface CanvasFlowProps {
  state: DrawingState;
  editable: boolean;
  // Whether dragging selects; otherwise it moves the view.
  selecting: boolean;
  embedded: boolean;
  onEdit: (id: string) => void;
  onLookAround: () => void;
  children: ReactNode;
}

export function CanvasFlow(props: CanvasFlowProps) {
  const { state, editable, selecting, embedded, onEdit, onLookAround, children } = props;
  const { drawing } = state;
  const flow = useReactFlow<FlowNode, FlowEdge>();
  // Held while pressing: it picks one thing out of a group, and moves without snapping.
  const [held, setHeld] = useState(false);
  const reconnecting = useRef(false);

  function handleConnectEnd(event: MouseEvent | TouchEvent, connection: FinalConnectionState) {
    const { fromNode, fromHandle, toNode } = connection;
    const from = drawing.nodes.find(({ id }) => id === fromNode?.id);
    if (reconnecting.current || !from || !fromHandle || toNode || connection.isValid) {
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
    onEdit(id);
  }

  function edit(_event: unknown, { id, type }: { id: string; type?: string }) {
    if (editable && type !== "device" && type !== "image" && type !== "sketch") {
      onEdit(id);
    }
  }

  function copyOnAlt(event: { altKey: boolean }) {
    if (event.altKey) {
      state.leaveCopy();
    }
  }

  return (
    <div
      className="size-full"
      onPointerDownCapture={(event) => {
        setHeld(event.ctrlKey || event.metaKey);
      }}
    >
      <ReactFlow<FlowNode, FlowEdge>
        nodes={drawing.nodes}
        edges={drawing.edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={(changes) => {
          state.onNodesChange(changes, held);
        }}
        onEdgesChange={state.onEdgesChange}
        onConnect={state.connect}
        onConnectEnd={handleConnectEnd}
        onReconnect={state.reconnect}
        onReconnectStart={() => {
          reconnecting.current = true;
        }}
        onReconnectEnd={(event, edge, fixedEnd, connection) => {
          reconnecting.current = false;
          if (connection.isValid) {
            return;
          }
          let end: "source" | "target" = "source";
          if (fixedEnd === "source") {
            end = "target";
          }
          state.loosen(edge, end, flow.screenToFlowPosition(pointOf(event)));
        }}
        onNodeDragStart={copyOnAlt}
        onSelectionDragStart={copyOnAlt}
        onNodeDragStop={(_event, _node, moved) => {
          state.dropped(moved.map(({ id }) => id));
        }}
        onSelectionDragStop={(_event, moved) => {
          state.dropped(moved.map(({ id }) => id));
        }}
        onNodeDoubleClick={edit}
        onEdgeDoubleClick={edit}
        onNodeContextMenu={(_event, node) => {
          if (editable && !node.selected) {
            state.select(node.id);
          }
        }}
        onEdgeContextMenu={(_event, edge) => {
          if (editable && !edge.selected) {
            state.select(edge.id);
          }
        }}
        onMoveStart={(event) => {
          // Without an event it is the canvas that moves the view.
          if (event) {
            onLookAround();
          }
        }}
        nodesDraggable={editable}
        nodesConnectable={editable}
        edgesReconnectable={editable}
        elementsSelectable={editable}
        nodesFocusable={false}
        edgesFocusable={false}
        disableKeyboardA11y
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.SmoothStep}
        connectionRadius={24}
        snapToGrid={!held}
        snapGrid={[GRID, GRID]}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode="Shift"
        selectionOnDrag={selecting}
        selectionMode={SelectionMode.Partial}
        panOnDrag={!selecting || [1]}
        panOnScroll={!embedded}
        zoomOnScroll={!embedded}
        preventScrolling={!embedded}
        zoomOnDoubleClick={false}
        minZoom={0.1}
        maxZoom={3}
        proOptions={{ hideAttribution: embedded }}
        className="bg-bg [--xy-background-color:transparent] [--xy-selection-background-color:transparent] [&_.react-flow__nodesselection]:z-1"
      >
        <Background gap={2 * GRID} color="#3a3a3a" />
        {children}
      </ReactFlow>
    </div>
  );
}
