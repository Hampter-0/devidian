import { useReactFlow, type Position } from "@xyflow/react";
import { ALIGNMENTS } from "./align.js";
import { usePartCommands } from "./diagrams/parts/use-part-commands.js";
import type { PartsState } from "./diagrams/parts/use-parts.js";
import type { ExportPart } from "./ExportDialog.js";
import { copyStyle } from "./styles.js";
import { stepped } from "./canvas-text.js";
import { withKind, withWords } from "./canvas-changes.js";
import { GRID, type FlowNode } from "./canvas-model.js";
import { SHAPES } from "./canvas-names.js";
import { nearestTo, sideOf, stepTo, WAYS } from "./canvas-way.js";
import type { InsertPlace } from "./CanvasToolbar.js";
import { nextShape } from "./drop-place.js";
import { TOOL_KEYS, type Tool } from "./tools.js";
import type { CanvasActions } from "./use-canvas-actions.js";
import type { DrawingState } from "./use-drawing.js";
import { FIT } from "./use-fitted-view.js";

interface CommandsInput {
  state: DrawingState;
  actions: CanvasActions;
  editable: boolean;
  // Whether someone may say something about it.
  comments: boolean;
  onTool: (tool: Tool) => void;
  onInsert: (place: InsertPlace | undefined) => void;
  onEdit: (id: string) => void;
  onHide: () => void;
  onExport: (part: ExportPart) => void;
  onHelp: () => void;
  // Starts a comment on what is selected.
  onComment: () => void;
  onToggleComments: () => void;
  parts: PartsState;
}

const GAP = 80;

// Which keys do what. One that returns false leaves the key to the browser.
export function useCanvasCommands(input: CommandsInput) {
  const { state, actions, editable, comments, onTool, onInsert, onEdit, onHide, parts } = input;
  const partCommands = usePartCommands(parts);
  const flow = useReactFlow();
  const { nodes, edges } = state.drawing;
  const chosen = nodes.filter(({ selected, type }) => selected && type !== "point");
  const lines = edges.filter(({ selected }) => selected);
  const ids = [...chosen, ...lines].map(({ id }) => id);
  const [first] = chosen;

  function resize(by: 1 | -1) {
    state.changeNodes(ids, (item) => {
      if (!("textSize" in item) && item.kind !== "code") {
        return item;
      }
      return withWords(item, { textSize: stepped(item.textSize, by) });
    });
  }

  function nextKind() {
    if (first?.data.item.kind !== "shape") {
      return false;
    }
    const at = SHAPES.indexOf(first.data.item.shape);
    const shape = SHAPES[(at + 1) % (SHAPES.length - 1)] ?? "rounded";
    state.changeNodes(ids, (item) => withKind(item, shape));
    return true;
  }

  function branch(way: Position) {
    if (!first) {
      return;
    }
    const side = sideOf(first, way, nodes);
    const step = stepTo(way, GAP);
    const next = nextShape(first, way, { x: side.x + step.x, y: side.y + step.y });
    const id = state.add(next.shape, next.place);
    state.connect({ source: first.id, sourceHandle: way, target: id, targetHandle: next.side });
  }

  function walk(way: Position) {
    // With nothing selected it starts somewhere.
    let next: FlowNode | undefined = nodes.find(({ type }) => type !== "point");
    if (first) {
      next = nearestTo(first, way, nodes);
    }
    if (next) {
      state.select(next.id);
    }
  }

  const view: Record<string, () => unknown> = {
    "shift+1": () => void flow.fitView(FIT),
    "shift+2": () => void flow.fitView({ ...FIT, nodes: chosen }),
    "ctrl+0": () => void flow.zoomTo(1),
    "ctrl+=": () => void flow.zoomIn(),
    "ctrl++": () => void flow.zoomIn(),
    "ctrl+-": () => void flow.zoomOut(),
    "ctrl+\\": onHide,
    "ctrl+/": input.onHelp,
    "alt+c": input.onToggleComments,
  };
  if (comments) {
    view.c = () => {
      onTool("comment");
    };
    view["ctrl+shift+m"] = input.onComment;
  }
  if (!editable) {
    return {
      ...view,
      escape: () => {
        onTool("hand");
      },
    };
  }
  const commands: Record<string, () => unknown> = {
    ...view,
    delete: state.remove,
    backspace: state.remove,
    escape: () => {
      onTool("select");
      onInsert(undefined);
      state.select();
    },
    enter: () => {
      const [id] = ids;
      if (id === undefined || ids.length > 1) {
        return false;
      }
      onEdit(id);
      return true;
    },
    tab: nextKind,
    "ctrl+z": state.undo,
    "ctrl+shift+z": state.redo,
    "ctrl+y": state.redo,
    "ctrl+a": state.selectAll,
    "ctrl+d": state.duplicate,
    "ctrl+g": state.bundle,
    "ctrl+shift+g": state.unbundle,
    "shift+f": state.group,
    "ctrl+shift+f": state.ungroup,
    "ctrl+alt+f": state.fit,
    "]": () => {
      state.reorder("front");
    },
    "[": () => {
      state.reorder("back");
    },
    "ctrl+]": () => {
      state.reorder("forward");
    },
    "ctrl+[": () => {
      state.reorder("backward");
    },
    "ctrl+e": () => {
      if (ids.length > 0) {
        input.onExport("selection");
        return;
      }
      input.onExport("all");
    },
    "ctrl+shift+k": () => {
      const [id] = ids;
      if (id === undefined || ids.length > 1) {
        return false;
      }
      void actions.copyLink(id);
      return true;
    },
    "ctrl+alt+c": () => {
      copyStyle(state.drawing);
    },
    "ctrl+alt+v": state.pasteStyle,
    "shift+alt+c": () => void actions.copyPicture("png"),
    "ctrl+shift+.": () => {
      resize(1);
    },
    "ctrl+shift+,": () => {
      resize(-1);
    },
    "/": () => {
      onInsert("all");
    },
    "\\": () => {
      onInsert("all");
    },
    i: () => {
      onInsert("icons");
    },
    "8": () => {
      onInsert("icons");
    },
  };
  for (const [key, tool] of Object.entries(TOOL_KEYS)) {
    commands[key] = () => {
      onTool(tool);
    };
  }
  for (const [key, way] of Object.entries(WAYS)) {
    commands[key] = () => {
      state.nudge(stepTo(way, GRID));
    };
    commands[`shift+${key}`] = () => {
      state.nudge(stepTo(way, 5 * GRID));
    };
    commands[`ctrl+${key}`] = () => {
      branch(way);
    };
    commands[`alt+${key}`] = () => {
      walk(way);
    };
  }
  if (chosen.length > 1) {
    for (const { to, keys } of ALIGNMENTS) {
      commands[keys] = () => {
        state.align(to);
      };
    }
  }
  return { ...commands, ...partCommands };
}
