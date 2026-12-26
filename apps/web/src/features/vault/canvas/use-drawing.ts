import type { Canvas, CanvasEdge, CanvasNode } from "@devidian/shared";
import {
  reconnectEdge,
  type Connection,
  type EdgeChangeset,
  type NodeChangeset,
} from "@xyflow/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { bundled, unbundled, wholeBundles } from "./canvas-bundles.js";
import { fitted, grouped, reordered, ungrouped, type Order } from "./canvas-groups.js";
import { withLine, withLooseEnd, type LineEnd } from "./canvas-lines.js";
import {
  chosenPart,
  groupsFirst,
  redrawn,
  tidied,
  intoGroups,
  isBusy,
  toCanvas,
  toDrawing,
  toFlowEdge,
  toFlowNode,
  unselected,
  withoutChosen,
  withPart,
  withItem,
  withPoints,
  itemOf,
  type Drawing,
  type FlowEdge,
  type FlowNode,
} from "./canvas-model.js";
import type { Alignment } from "./align.js";
import {
  aligned,
  chosenNodeIds,
  shifted,
  stretched,
  withCopyLeft,
  type Box,
} from "./canvas-moves.js";
import { withLineStyle, withStyle } from "./styles.js";
import { newEdge, type NewNode } from "./new-items.js";
import { isDrawnHere, type SharedCanvas } from "./shared-canvas.js";
import type { Place } from "./sketch-path.js";

const NUDGE = { x: 20, y: 20 };

// What is on a canvas and everything that can change it. Every finished change is one step to undo.
export function useDrawing(canvas: SharedCanvas) {
  const [drawing, setDrawing] = useState(() => toDrawing(canvas.read()));
  // As it was when it was last written or shown.
  const known = useRef<Canvas>(undefined);
  const steps = useSyncExternalStore(canvas.subscribe, canvas.getHistory);

  // Right after it is shown, so nothing of the others can come in between.
  useLayoutEffect(() => {
    if (isBusy(drawing)) {
      return;
    }
    const next = toCanvas(drawing);
    if (known.current) {
      canvas.write(known.current, next);
    }
    known.current = next;
  }, [drawing, canvas]);

  useEffect(
    () =>
      canvas.subscribe((origin) => {
        if (!isDrawnHere(origin)) {
          const [now, last] = [canvas.read(), known.current ?? canvas.read()];
          setDrawing((before) => redrawn(before, now, last));
        }
      }),
    [canvas],
  );

  function add(item: NewNode, at: Place, selected = true) {
    const id = crypto.randomUUID();
    const place = { id, x: Math.round(at.x), y: Math.round(at.y), parentId: null };
    const node = {
      ...toFlowNode({ ...item, ...place }, selected),
      // Without a size it is hidden until it is measured, and you can't type in what is hidden.
      initialWidth: 200,
      initialHeight: 80,
    };
    setDrawing((before) => {
      const { nodes, edges } = unselected(before);
      return { nodes: intoGroups(groupsFirst([...nodes, node]), new Set([id])), edges };
    });
    return id;
  }

  return {
    drawing,
    ...steps,
    undo: canvas.undo,
    redo: canvas.redo,
    add,
    // Alone selects only the thing itself and not what it is bundled with.
    onNodesChange: (changes: NodeChangeset<FlowNode>, alone: boolean) => {
      setDrawing((before) => {
        let { nodes } = withPoints({ ...before, nodes: changes.applyTo(before.nodes) });
        const picked = nodes.some(({ selected }, index) => {
          return selected && !before.nodes[index]?.selected;
        });
        if (picked && !alone) {
          nodes = wholeBundles(nodes);
        }
        return { ...before, nodes };
      });
    },
    onEdgesChange: (changes: EdgeChangeset<FlowEdge>) => {
      setDrawing((before) => {
        const next = withPoints({ ...before, edges: changes.applyTo(before.edges) });
        const picked = next.edges.some(({ selected }) => selected);
        if (!picked) {
          return next;
        }
        return { ...next, nodes: wholeBundles(next.nodes) };
      });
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
      setDrawing(tidied);
    },
    addLine: (from: LineEnd, to: LineEnd, end: CanvasEdge["end"]) => {
      setDrawing((before) => withLine(before, from, to, end));
    },
    loosen: (edge: FlowEdge, end: "source" | "target", place: Place) => {
      setDrawing((before) => withLooseEnd(before, edge, end, place));
    },
    // While it is busy, nothing is saved yet.
    shift: (ids: string[], by: Place, busy = false) => {
      setDrawing((before) => {
        const next = shifted(before, new Set(ids), by, busy);
        if (busy) {
          return next;
        }
        return { ...next, nodes: intoGroups(next.nodes, new Set(ids)) };
      });
    },
    align: (to: Alignment) => {
      setDrawing((before) => aligned(before, to));
    },
    nudge: (by: Place) => {
      setDrawing((before) => shifted(before, chosenNodeIds(before), by));
    },
    stretch: (before: Drawing, from: Box, to: Box, busy: boolean) => {
      setDrawing(stretched(before, from, to, busy));
    },
    leaveCopy: () => {
      setDrawing(withCopyLeft);
    },
    changeNodes: (ids: string[], change: (item: CanvasNode) => CanvasNode) => {
      setDrawing((before) => ({
        ...before,
        nodes: before.nodes.map((node) => {
          if (!ids.includes(node.id)) {
            return node;
          }
          return withItem(node, change(itemOf(node)));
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
    pasteStyle: () => {
      setDrawing((before) => ({
        nodes: before.nodes.map((node) => {
          if (!node.selected) {
            return node;
          }
          return withItem(node, withStyle(itemOf(node)));
        }),
        edges: before.edges.map((edge) => {
          if (!edge.data || !edge.selected) {
            return edge;
          }
          return { ...edge, data: { item: withLineStyle(edge.data.item) } };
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
    bundle: () => {
      setDrawing(bundled);
    },
    unbundle: () => {
      setDrawing(unbundled);
    },
    fit: () => {
      setDrawing(fitted);
    },
    select: (...ids: string[]) => {
      setDrawing(({ nodes, edges }) => {
        const next = withPoints({
          nodes: nodes.map((node) => ({ ...node, selected: ids.includes(node.id) })),
          edges: edges.map((edge) => ({ ...edge, selected: ids.includes(edge.id) })),
        });
        return { ...next, nodes: wholeBundles(next.nodes) };
      });
    },
    drop: (id: string) => {
      setDrawing(({ nodes, edges }) => ({
        nodes: nodes.filter((node) => node.id !== id),
        edges: edges.filter(({ source, target }) => source !== id && target !== id),
      }));
    },
    // Makes another kind of thing of it, in the same place.
    turnInto: (id: string, item: NewNode) => {
      setDrawing((before) => ({
        ...before,
        nodes: before.nodes.map((node) => {
          if (node.id !== id) {
            return node;
          }
          const { x, y, parentId } = itemOf(node);
          return toFlowNode({ ...item, id, x, y, parentId }, true);
        }),
      }));
    },
    reorder: (to: Order) => {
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
