import type { Canvas, CanvasEdge, CanvasNode } from "@devidian/shared";
import {
  reconnectEdge,
  type Connection,
  type EdgeChangeset,
  type NodeChangeset,
} from "@xyflow/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createHistory } from "./canvas-history.js";
import { grouped, reordered, ungrouped } from "./canvas-groups.js";
import {
  chosenPart,
  groupsFirst,
  intoGroups,
  toCanvas,
  toDrawing,
  toFlowEdge,
  toFlowNode,
  unselected,
  withoutChosen,
  withSelection,
  withPart,
  type Drawing,
  type FlowEdge,
  type FlowNode,
} from "./canvas-model.js";
import { newEdge, type NewNode } from "./new-items.js";

const NUDGE = { x: 20, y: 20 };

function isBusy({ nodes }: Drawing) {
  return nodes.some(({ dragging, resizing }) => dragging === true || resizing === true);
}

// What is on a canvas and everything that can change it. Every finished change is one step to undo.
export function useDrawing(canvas: Canvas, onChange: (canvas: string) => void) {
  const [drawing, setDrawing] = useState(() => toDrawing(canvas));
  const [history] = useState(() => createHistory(JSON.stringify(toCanvas(drawing))));
  const steps = useSyncExternalStore(history.subscribe, history.getState);

  useEffect(() => {
    if (isBusy(drawing)) {
      return;
    }
    const text = JSON.stringify(toCanvas(drawing));
    if (history.record(text)) {
      onChange(text);
    }
  }, [drawing, history, onChange]);

  function show(text: string | undefined) {
    if (text !== undefined) {
      // This was written here, and checking it again would put its parts in another order.
      const next = toDrawing(JSON.parse(text) as Canvas);
      setDrawing((before) => withSelection(next, before));
      onChange(text);
    }
  }

  function add(item: NewNode, at: { x: number; y: number }) {
    const id = crypto.randomUUID();
    const place = { id, x: Math.round(at.x), y: Math.round(at.y), parentId: null };
    const node = toFlowNode({ ...item, ...place }, true);
    setDrawing((before) => {
      const { nodes, edges } = unselected(before);
      return { nodes: intoGroups(groupsFirst([...nodes, node]), new Set([id])), edges };
    });
    return id;
  }

  return {
    drawing,
    ...steps,
    undo: () => {
      show(history.undo());
    },
    redo: () => {
      show(history.redo());
    },
    add,
    onNodesChange: (changes: NodeChangeset<FlowNode>) => {
      setDrawing((before) => ({
        ...before,
        nodes: changes.applyTo(before.nodes),
      }));
    },
    onEdgesChange: (changes: EdgeChangeset<FlowEdge>) => {
      setDrawing((before) => ({
        ...before,
        edges: changes.applyTo(before.edges),
      }));
    },
    dropped: (ids: string[]) => {
      setDrawing((before) => ({ ...before, nodes: intoGroups(before.nodes, new Set(ids)) }));
    },
    connect: (connection: Connection) => {
      setDrawing((before) => ({
        ...before,
        edges: [...before.edges, toFlowEdge(newEdge(connection))],
      }));
    },
    reconnect: (edge: FlowEdge, connection: Connection) => {
      setDrawing((before) => ({
        ...before,
        edges: reconnectEdge(edge, connection, before.edges, { shouldReplaceId: false }),
      }));
    },
    changeNodes: (ids: string[], change: (item: CanvasNode) => CanvasNode) => {
      setDrawing((before) => ({
        ...before,
        nodes: before.nodes.map((node) => {
          if (!ids.includes(node.id)) {
            return node;
          }
          return { ...node, data: { item: change(node.data.item) } };
        }),
      }));
    },
    changeEdges: (ids: string[], change: (item: CanvasEdge) => CanvasEdge) => {
      setDrawing((before) => ({
        ...before,
        edges: before.edges.map((edge) => {
          if (!edge.data || !ids.includes(edge.id)) {
            return edge;
          }
          return { ...edge, data: { item: change(edge.data.item) } };
        }),
      }));
    },
    // Lines to a column that is gone go with it.
    keepSides: (nodeId: string, columnIds: string[]) => {
      const stays = (id: string, side: string | null | undefined) =>
        id !== nodeId || !side?.includes(":") || columnIds.includes(side.split(":")[0] ?? "");
      setDrawing((before) => ({
        ...before,
        edges: before.edges.filter(
          ({ source, sourceHandle, target, targetHandle }) =>
            stays(source, sourceHandle) && stays(target, targetHandle),
        ),
      }));
    },
    chosen: () => chosenPart(drawing),
    remove: () => {
      setDrawing(withoutChosen);
    },
    paste: (part: Canvas) => {
      setDrawing((before) => withPart(before, part, NUDGE));
    },
    duplicate: () => {
      setDrawing((before) => withPart(before, chosenPart(before), NUDGE));
    },
    group: () => {
      setDrawing(grouped);
    },
    ungroup: () => {
      setDrawing(ungrouped);
    },
    reorder: (to: "front" | "back") => {
      setDrawing((before) => reordered(before, to));
    },
    selectAll: () => {
      setDrawing(({ nodes, edges }) => ({
        nodes: nodes.map((node) => ({ ...node, selected: true })),
        edges: edges.map((edge) => ({ ...edge, selected: true })),
      }));
    },
  };
}

export type DrawingState = ReturnType<typeof useDrawing>;
