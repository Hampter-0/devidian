import { GRID } from "../../canvas-model.js";
import { stepTo, WAYS } from "../../canvas-way.js";
import { copyPartStyle, partStyle } from "../../styles.js";
import { ALIGNMENTS } from "../../align.js";
import { nextOf, PART_SHAPES, shapeWord, TYPES } from "./part-names.js";
import { PART_TOOLS, type PartTool } from "./part-tools.js";
import type { PartsState } from "./use-parts.js";

const KINDS = Object.keys(TYPES);

// Picks a tool, or puts down at once what has only one place to go.
export function usePartTool(parts: PartsState) {
  return ({ id, part }: PartTool) => {
    if (id === "pool" && part) {
      parts.add(part);
      return;
    }
    if (id === "lane") {
      if (part && parts.pool !== undefined) {
        parts.add(part, parts.pool);
      }
      return;
    }
    parts.chooseTool(id);
  };
}

// What the keys do while a diagram is selected. The others keep doing what they did.
export function usePartCommands(parts: PartsState) {
  const { active, keys, parts: chosen, any } = parts;
  const pickTool = usePartTool(parts);
  if (!active) {
    return {};
  }
  const commands: Record<string, () => unknown> = {
    "ctrl+a": parts.pickAll,
  };
  for (const tool of PART_TOOLS[active.diagram] ?? []) {
    commands[tool.shortcut.toLowerCase()] = () => {
      pickTool(tool);
    };
  }
  if (parts.tool !== "select" || any) {
    commands.escape = () => {
      if (parts.tool !== "select") {
        parts.chooseTool("select");
        return;
      }
      parts.pickNone();
    };
  }
  if (!any) {
    return commands;
  }
  Object.assign(commands, { delete: parts.remove, backspace: parts.remove });
  if (keys.length === 0) {
    return commands;
  }
  const [first] = chosen;
  Object.assign(commands, {
    tab: () => {
      nextLook(parts);
    },
    "ctrl+d": parts.duplicate,
    "ctrl+g": parts.group,
    "ctrl+alt+c": () => {
      copyPartStyle(first?.props ?? {});
    },
    "ctrl+alt+v": () => {
      parts.change(partStyle());
    },
  });
  for (const [key, way] of Object.entries(WAYS)) {
    commands[key] = () => {
      parts.nudge(stepTo(way, GRID));
    };
    commands[`shift+${key}`] = () => {
      parts.nudge(stepTo(way, 5 * GRID));
    };
    commands[`ctrl+${key}`] = () => {
      if (first && keys.length === 1) {
        parts.branch(first.key, way);
      }
    };
  }
  if (keys.length > 1) {
    for (const { to, keys: combo } of ALIGNMENTS) {
      commands[combo] = () => {
        parts.align(to);
      };
    }
  }
  return commands;
}

// The next shape, or in a process the next kind of step.
function nextLook({ active, changeEach }: PartsState) {
  changeEach(({ look, type, isGroup }) => {
    if (isGroup) {
      return {};
    }
    if (active?.diagram === "process") {
      return { type: nextOf(KINDS, type) };
    }
    return { shape: shapeWord(nextOf(PART_SHAPES, look.shape ?? "rounded")) };
  });
}
