import type { Graph, GraphPart } from "./graph.js";
import { lineOf } from "./elk-layout.js";
import { captionSize, lineLook, shapeSize, sizedLook, wordsSize } from "./measure.js";
import { ranksOf, rowsOf } from "./process-rows.js";
import { areasOf, findRoutes, headOf } from "./find-routes.js";
import type { Area, Scene, SceneBlock, SceneFrame, SceneLine } from "./scene.js";

const LABEL = 36;
const ROOM = 28;
const GAP = 48;
const BETWEEN = 32;

function blockOf(part: GraphPart) {
  const { look, type } = part;
  if (type === "event") {
    return captionSize({ ...part, look: { ...look, shape: "circle" } });
  }
  if (type === "gateway") {
    return captionSize({ ...part, look: { ...look, shape: "diamond" } });
  }
  return shapeSize(part);
}

export function layoutProcess(graph: Graph): Scene {
  const upright = graph.settings.direction === "down" || graph.settings.direction === "up";
  // Everything is worked out along the process and across it, and turned at the end.
  const turn = (along: number, across: number, long: number, wide: number): Area => {
    if (upright) {
      return { x: across, y: along, width: wide, height: long };
    }
    return { x: along, y: across, width: long, height: wide };
  };
  const ranks = ranksOf(graph.lines);
  const rows = rowsOf(graph);
  const blocks = rows.map(({ parts, lane, pool }) => {
    const sorted = parts.toSorted((a, b) => (ranks.get(a.key) ?? 0) - (ranks.get(b.key) ?? 0));
    return sorted.map((part) => {
      const block = { ...blockOf(part), parent: (lane ?? pool)?.key };
      if (upright) {
        return { block, long: block.height, wide: block.width };
      }
      return { block, long: block.width, wide: block.height };
    });
  });
  const labels = graph.lines.map(({ label, from, wrap }) => {
    const look = graph.parts.find(({ key }) => key === from)?.look;
    if (!look || !label || upright) {
      return 0;
    }
    return wordsSize(label, { ...look, wrap }).width + ROOM;
  });
  const gap = Math.max(GAP, ...labels);

  // Compact packs every row from the start; otherwise a step stands in the same column everywhere.
  const columnOf = (key: string, index: number) => {
    if (graph.settings.layout === "compact") {
      return index;
    }
    return ranks.get(key) ?? 0;
  };
  const longest: number[] = [];
  blocks.forEach((row) => {
    row.forEach(({ block, long }, index) => {
      const column = columnOf(block.key, index);
      longest[column] = Math.max(longest[column] ?? 0, long);
    });
  });
  const starts: number[] = [];
  let end = 2 * LABEL + ROOM;
  for (let column = 0; column < longest.length; column += 1) {
    starts[column] = end;
    end += (longest[column] ?? 0) + gap;
  }
  const length = Math.max(end - gap + ROOM, 2 * LABEL + 160);

  const scene: Scene = { frames: [], blocks: [], lines: [], bars: [], loose: true };
  const frames = new Map<string, SceneFrame>();
  let across = 0;
  rows.forEach(({ pool, lane }, index) => {
    if (index > 0 && rows[index - 1]?.pool !== pool) {
      across += BETWEEN;
    }
    const row = blocks[index] ?? [];
    const used = new Map<number, number>();
    const placed = row.map((item, order) => {
      const column = columnOf(item.block.key, order);
      const above = used.get(column) ?? 0;
      used.set(column, above + item.wide + ROOM);
      return { ...item, column, above };
    });
    const wide = Math.max(96, ...[...used.values()].map((size) => size + ROOM));
    for (const { block, long, wide: size, column, above } of placed) {
      const free = wide - (used.get(column) ?? 0) + ROOM;
      const along = (starts[column] ?? 0) + ((longest[column] ?? 0) - long) / 2;
      scene.blocks.push({ ...block, ...turn(along, across + above + free / 2, long, size) });
    }
    if (pool) {
      const known = frames.get(pool.key);
      const start = known?.[startOf()] ?? across;
      const area = turn(0, start, length, across + wide - start);
      frames.set(pool.key, frameOf(pool, area, "lane"));
    }
    if (lane) {
      const area = turn(LABEL, across, length - LABEL, wide);
      const look = { ...lane.look, color: lane.look.color ?? pool?.look.color };
      frames.set(lane.key, frameOf({ ...lane, look }, area, "lane"));
    }
    across += wide;
  });

  function startOf() {
    if (upright) {
      return "x" as const;
    }
    return "y" as const;
  }
  function frameOf({ key, look, parent }: GraphPart, area: Area, kind: "lane"): SceneFrame {
    return { key, look, parent, kind, upright: !upright, ...area };
  }

  // The pools first, so that their lanes lie over them.
  scene.frames = [...frames.values()].sort((a, b) => Number(!!a.parent) - Number(!!b.parent));
  const lines = processLines(graph, scene.blocks, scene.frames);
  const look = lineLook(graph.parts[0]?.look, true);
  scene.lines = findRoutes({
    lines,
    known: [],
    areas: new Map(scene.blocks.map((block) => [block.key, block])),
    obstacles: [...scene.blocks.flatMap(areasOf), ...scene.frames.map(headOf)],
    sizeOf: (line) => wordsSize(line.label, sizedLook(look, line)),
  });
  return { ...scene, legend: graph.legend };
}

function processLines({ lines }: Graph, blocks: SceneBlock[], frames: SceneFrame[]): SceneLine[] {
  const parents = new Map(blocks.map(({ key, parent }) => [key, parent]));
  const poolOf = (key: string) => {
    const parent = parents.get(key);
    return frames.find((frame) => frame.key === parent)?.parent ?? parent;
  };
  return lines
    .filter(({ from, to }) => parents.has(from) && parents.has(to))
    .map((line) => {
      const drawn = lineOf(line);
      // What goes from one pool to another is a message.
      return { ...drawn, dashed: drawn.dashed || poolOf(line.from) !== poolOf(line.to) };
    });
}
