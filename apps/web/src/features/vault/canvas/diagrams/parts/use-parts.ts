import type { CanvasNode } from "@devidian/shared";
import { Position } from "@xyflow/react";
import { useRef, useState } from "react";
import { shiftsTo, type Alignment } from "../../align.js";
import type { Place } from "../../sketch-path.js";
import type { DrawingState } from "../../use-drawing.js";
import type { PropChanges } from "../edit/code-words.js";
import { codeOf, parentOf, withCopied, withGroupAround } from "../edit/copy-parts.js";
import { withLineBetween, withLineChanged, type LineChanges } from "../edit/edit-lines.js";
import {
  withGroupMoved,
  withName,
  withoutParts,
  withPart,
  withProps,
  type NewPart,
} from "../edit/edit-parts.js";
import { readGraph, type GraphPart } from "../graph.js";
import type { Grow } from "../moves.js";
import type { Area } from "../scene.js";
import { withEdited } from "../with-code.js";
import { hasParts } from "./part-tools.js";
import { pieceIn, pieceText } from "./piece.js";

type DiagramItem = Extract<CanvasNode, { kind: "diagram" }>;

interface Picked {
  id: string;
  keys: string[];
  lines: string[];
}

// What the drawing of a diagram can do that its code can't.
export interface DrawnDiagram {
  areas: () => Map<string, Area>;
  move: (by: Map<string, Place>) => void;
  resize: (key: string, grow: Grow | undefined) => void;
}

const NOTHING: Picked = { id: "", keys: [], lines: [] };
const EMPTY = { parts: [], lines: [] };

// The one diagram that is selected, when its parts can be changed on the canvas.
function activeIn({ drawing }: DrawingState, editable: boolean): DiagramItem | undefined {
  const nodes = drawing.nodes.filter(({ selected, type }) => selected && type !== "point");
  const item = nodes[0]?.data.item;
  const alone = nodes.length === 1 && !drawing.edges.some(({ selected }) => selected);
  if (!editable || !alone || item?.kind !== "diagram" || !hasParts(item.diagram)) {
    return undefined;
  }
  return item;
}

function toggled(all: string[], one: string) {
  if (all.includes(one)) {
    return all.filter((other) => other !== one);
  }
  return [...all, one];
}

// A copy that is connected looks like what it comes from.
function likeness({ look, type }: GraphPart, props: Record<string, string>) {
  const next: Record<string, string> = {};
  for (const name of ["shape", "color", "type"]) {
    const value = props[name];
    if (value !== undefined) {
      next[name] = value;
    }
  }
  if (look.icon !== undefined && !look.shape && type === "activity") {
    next.icon = look.icon;
  }
  return next;
}

// Selecting and changing the parts of the diagram that is selected. Every change is written in
// its code.
export function useParts(state: DrawingState, editable: boolean) {
  const active = activeIn(state, editable);
  const [picked, setPicked] = useState(NOTHING);
  const [tool, setTool] = useState({ id: "", name: "select", icon: "" });
  // The group that something new would go in.
  const [over, setOver] = useState<string>();
  const drawn = useRef(new Map<string, DrawnDiagram>());

  const source = { code: active?.text ?? "", diagram: active?.diagram ?? ("flow" as const) };
  const graph = active && readGraph(source.code, source.diagram);
  const { parts: all, lines: allLines } = graph ?? EMPTY;
  const isMine = picked.id === active?.id;
  const parts = all.filter(({ key }) => isMine && picked.keys.includes(key));
  const lines = allLines.filter(({ id }) => isMine && picked.lines.includes(id));
  const keys = parts.map(({ key }) => key);
  const lineIds = lines.map(({ id }) => id);
  let toolName = "select";
  if (tool.id === active?.id) {
    toolName = tool.name;
  }

  // The pool that a new lane would go in.
  let pool: string | undefined;
  const [first] = parts;
  if (active?.diagram === "process" && parts.length === 1 && first?.isGroup) {
    pool = first.parent ?? first.key;
  }

  function pick(id: string, nextKeys: string[], nextLines: string[] = []) {
    setPicked({ id, keys: nextKeys, lines: nextLines });
  }

  function write(code: string, nextKeys = keys, renamed?: Record<string, string>) {
    if (!active) {
      return;
    }
    state.changeNodes([active.id], (item) => withEdited(item, code, renamed));
    pick(active.id, nextKeys, lineIds);
  }

  function chooseTool(name: string, icon = "") {
    setOver(undefined);
    setTool({ id: active?.id ?? "", name, icon });
  }

  function shift(by: Map<string, Place>) {
    if (active) {
      drawn.current.get(active.id)?.move(by);
    }
  }

  function group() {
    if (keys.length > 0) {
      const { name, code } = withGroupAround(source, keys);
      write(code, [name]);
    }
  }

  function remove() {
    write(withoutParts(source, keys, lineIds), []);
  }

  function paste(text: string) {
    const piece = pieceIn(text);
    if (!active || !piece) {
      return false;
    }
    let parent = parentOf(source, keys);
    if (parts.length === 1 && first?.isGroup) {
      parent = first.key;
    }
    const copied = withCopied(source, piece.code, parent);
    if (copied) {
      write(copied.code, copied.keys);
    }
    return copied !== undefined;
  }

  return {
    active,
    parts,
    lines,
    keys,
    lineIds,
    pool,
    any: parts.length + lines.length > 0,
    tool: toolName,
    toolIcon: tool.icon,
    over,
    setOver,
    chooseTool,
    pick,
    pickMore: (id: string, key: string | undefined, line: string | undefined) => {
      let next = { keys, lines: lineIds };
      if (key !== undefined) {
        next = { ...next, keys: toggled(keys, key) };
      }
      if (line !== undefined) {
        next = { ...next, lines: toggled(lineIds, line) };
      }
      pick(id, next.keys, next.lines);
    },
    pickNone: () => {
      setPicked(NOTHING);
    },
    pickAll: () => {
      if (active) {
        pick(
          active.id,
          all.map(({ key }) => key),
          allLines.map(({ id }) => id),
        );
      }
    },
    register: (id: string, diagram: DrawnDiagram | undefined) => {
      if (diagram) {
        drawn.current.set(id, diagram);
      } else {
        drawn.current.delete(id);
      }
    },
    add: (part: NewPart, parent?: string) => {
      const { name, code } = withPart(source, part, parent);
      write(code, [name]);
      chooseTool("select");
    },
    connect: (from: string, to: string) => {
      write(withLineBetween(source.code, from, to), []);
      chooseTool("select");
    },
    // Something like it on that side, with a line to it.
    branch: (key: string, way: Position) => {
      const part = all.find((each) => each.key === key);
      if (!part || part.isGroup) {
        return;
      }
      const props = likeness(part, part.props);
      const { name, code } = withPart(source, { name: key, props }, part.parent);
      const back = BACK[graph?.settings.direction ?? "down"] === way;
      let ends: [string, string] = [key, name];
      if (back) {
        ends = [name, key];
      }
      write(withLineBetween(code, ...ends), [key]);
    },
    change: (changes: PropChanges) => {
      write(withProps(source, keys, changes));
    },
    changeEach: (changes: (part: GraphPart) => PropChanges) => {
      let { code } = source;
      for (const part of parts) {
        code = withProps({ ...source, code }, [part.key], changes(part));
      }
      write(code);
    },
    changeLines: (changes: LineChanges) => {
      write(withLineChanged(source, lineIds, changes));
    },
    rename: (key: string, name: string) => {
      const next = withName(source, key, name);
      write(next.code, [next.name], { [key]: next.name });
    },
    moveGroup: (key: string, by: 1 | -1) => {
      write(withGroupMoved(source, key, by));
    },
    resize: (key: string, grow: Grow | undefined) => {
      drawn.current.get(active?.id ?? "")?.resize(key, grow);
    },
    nudge: (by: Place) => {
      shift(new Map(keys.map((key) => [key, by])));
    },
    // Where it is in the diagram.
    areaOf: (key: string | undefined) =>
      drawn.current
        .get(active?.id ?? "")
        ?.areas()
        .get(key ?? ""),
    align: (to: Alignment) => {
      const areas = drawn.current.get(active?.id ?? "")?.areas();
      const chosen = [...(areas ?? [])].filter(([key]) => keys.includes(key));
      shift(shiftsTo(new Map(chosen), to));
    },
    copied: () => pieceText({ ...source, code: codeOf(source, keys) }),
    duplicate: () => {
      const copy = withCopied(source, codeOf(source, keys), parentOf(source, keys));
      if (copy) {
        write(copy.code, copy.keys);
      }
    },
    group,
    remove,
    paste,
  };
}

const BACK: Record<string, Position> = {
  down: Position.Top,
  up: Position.Bottom,
  right: Position.Left,
  left: Position.Right,
};

export type PartsState = ReturnType<typeof useParts>;
