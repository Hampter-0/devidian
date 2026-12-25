import type { Canvas, CanvasEdge, CanvasNode } from "@devidian/shared";
import { longestRise } from "./longest-rise.js";
import { Doc, UndoManager, type Map as SharedMap, type Transaction } from "yjs";

export interface HistoryState {
  canUndo: boolean;
  canRedo: boolean;
}

interface Kept<Item> {
  item: Item;
  // What is higher lies on top.
  at: number;
}

type KeptItems<Item> = SharedMap<Kept<Item>>;

// How changes made on this page are marked.
const HERE = "canvas";

const order = <Item extends { id: string }>(one: Kept<Item>, other: Kept<Item>) =>
  one.at - other.at || one.item.id.localeCompare(other.item.id);

const listOf = <Item extends { id: string }>(items: KeptItems<Item>) =>
  [...items.values()].sort(order).map(({ item }) => item);

// People can delete a thing while someone else ties a line to it or puts something in it.
function wholeCanvas(nodes: CanvasNode[], edges: CanvasEdge[]): Canvas {
  const ids = new Set(nodes.map(({ id }) => id));
  return {
    nodes: nodes.map((node) => {
      if (node.parentId === null || ids.has(node.parentId)) {
        return node;
      }
      return { ...node, parentId: null };
    }),
    edges: edges.filter(({ source, target }) => ids.has(source) && ids.has(target)),
  };
}

// Where every thing lies, changing as few of the places there are as possible.
function placesOf<Item extends { id: string }>(items: KeptItems<Item>, list: Item[]) {
  const placed = list.flatMap(({ id }) => {
    const at = items.get(id)?.at;
    if (at === undefined) {
      return [];
    }
    return [{ id, at }];
  });
  const staying = longestRise(placed);
  const places = new Map(staying.map(({ id, at }) => [id, at]));
  let last = 0;
  let above = 0;
  for (const { id } of list) {
    const at = places.get(id);
    if (at !== undefined) {
      last = at;
      above += 1;
      continue;
    }
    last = (last + (staying[above]?.at ?? last + 2)) / 2;
    places.set(id, last);
  }
  return places;
}

function isReordered(before: { id: string }[], after: { id: string }[]) {
  const [old, now] = [before, after].map((list) => list.map(({ id }) => id));
  const stayed = (old ?? []).filter((id) => now?.includes(id));
  return stayed.join() !== (now ?? []).filter((id) => old?.includes(id)).join();
}

// Writes only what is different from before, so it leaves alone what others changed meanwhile.
function writeList<Item extends { id: string }>(
  items: KeptItems<Item>,
  before: Item[],
  after: Item[],
) {
  const old = new Map(before.map((item) => [item.id, JSON.stringify(item)]));
  const ids = new Set(after.map(({ id }) => id));
  const moved = isReordered(before, after);
  const isNew = after.some(({ id }) => !items.has(id));
  let places = new Map<string, number>();
  if (moved || isNew) {
    places = placesOf(items, after);
  }
  for (const id of old.keys()) {
    if (!ids.has(id) && items.has(id)) {
      items.delete(id);
    }
  }
  for (const item of after) {
    const kept = items.get(item.id);
    const isSame = old.get(item.id) === JSON.stringify(item);
    if (isSame && (!kept || !moved)) {
      continue;
    }
    let { at = 0 } = kept ?? {};
    if (moved || !kept) {
      at = places.get(item.id) ?? 0;
    }
    let next: Kept<Item> = { item, at };
    if (isSame && kept) {
      next = { ...kept, at };
    }
    if (JSON.stringify(next) !== JSON.stringify(kept)) {
      items.set(item.id, next);
    }
  }
}

const nodesOf = (doc: Doc): KeptItems<CanvasNode> => doc.getMap("nodes");
const edgesOf = (doc: Doc): KeptItems<CanvasEdge> => doc.getMap("edges");

function writeCanvas(doc: Doc, before: Canvas, after: Canvas, origin?: string) {
  doc.transact(() => {
    writeList(nodesOf(doc), before.nodes, after.nodes);
    writeList(edgesOf(doc), before.edges, after.edges);
  }, origin);
}

// A canvas that everyone who has the note open draws on. Undoing only undoes your own changes.
export function createSharedCanvas(doc: Doc) {
  const nodes = nodesOf(doc);
  const edges = edgesOf(doc);
  const parts: unknown[] = [nodes, edges];
  const undos = new UndoManager([nodes, edges], {
    trackedOrigins: new Set([HERE]),
    captureTimeout: 0,
  });
  let history: HistoryState = { canUndo: false, canRedo: false };

  const read = () => wholeCanvas(listOf(nodes), listOf(edges));

  return {
    read,
    write: (before: Canvas, after: Canvas) => {
      writeCanvas(doc, before, after, HERE);
    },
    // Puts another canvas in its place, which isn't a step to undo.
    replace: (canvas: Canvas) => {
      writeCanvas(doc, read(), canvas);
    },
    undo: () => {
      undos.undo();
    },
    redo: () => {
      undos.redo();
    },
    getHistory: () => {
      const next = { canUndo: undos.canUndo(), canRedo: undos.canRedo() };
      if (next.canUndo !== history.canUndo || next.canRedo !== history.canRedo) {
        history = next;
      }
      return history;
    },
    // Tells where a change came from as well.
    subscribe: (listener: (origin: unknown) => void) => {
      const tell = (_doc: Doc, changes: Transaction[]) => {
        for (const { origin, changed } of changes) {
          if ([...changed.keys()].some((part) => parts.includes(part))) {
            listener(origin);
          }
        }
      };
      doc.on("afterAllTransactions", tell);
      return () => {
        doc.off("afterAllTransactions", tell);
      };
    },
  };
}

export type SharedCanvas = ReturnType<typeof createSharedCanvas>;

export const isDrawnHere = (origin: unknown) => origin === HERE;

export const EMPTY_CANVAS: Canvas = { nodes: [], edges: [] };

export function seedCanvas(doc: Doc, canvas: Canvas) {
  writeCanvas(doc, EMPTY_CANVAS, canvas);
}

// A canvas nobody else draws on, such as one to look at only.
export function canvasAlone(canvas: Canvas) {
  const doc = new Doc();
  seedCanvas(doc, canvas);
  return createSharedCanvas(doc);
}
