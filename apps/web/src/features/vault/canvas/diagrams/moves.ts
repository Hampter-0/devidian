import type { Place } from "../sketch-path.js";
import { areasOf, findRoutes } from "./find-routes.js";
import { lineLook, sizedLook, wordsSize } from "./measure.js";
import { withEndsOnto } from "./onto-shape.js";
import { routeOf, throughPoints, tiedArea, type Route } from "./routes.js";
import {
  around,
  type Area,
  type Scene,
  type SceneBlock,
  type SceneFrame,
  type SceneLine,
} from "./scene.js";

// How much larger a group is than what is in it.
export interface Grow {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type Moves = Record<string, Place & { grow?: Grow }>;

export interface DrawnLine extends SceneLine, Route {
  labelAt: Place;
}

export interface DrawnScene extends Omit<Scene, "lines"> {
  lines: DrawnLine[];
}

const STAYS: Place = { x: 0, y: 0 };
const ROOM = { side: 24, top: 48 };

const plus = (place: Place, by: Place): Place => ({ x: place.x + by.x, y: place.y + by.y });

type Parts = Pick<Scene, "blocks" | "frames">;

function grown({ x, y, width, height }: Area, grow: Grow | undefined): Area {
  if (!grow) {
    return { x, y, width, height };
  }
  return {
    x: x - grow.left,
    y: y - grow.top,
    width: width + grow.left + grow.right,
    height: height + grow.top + grow.bottom,
  };
}

function blocksIn(scene: Parts, key: string): SceneBlock[] {
  const frames = scene.frames.filter(({ parent }) => parent === key);
  return [
    ...scene.blocks.filter(({ parent }) => parent === key),
    ...frames.flatMap((frame) => blocksIn(scene, frame.key)),
  ];
}

// What goes along when a frame is dragged.
export function keysIn(scene: Parts, key: string): string[] {
  const frames = scene.frames.filter(({ parent }) => parent === key);
  return [
    key,
    ...scene.blocks.filter(({ parent }) => parent === key).map((block) => block.key),
    ...frames.flatMap((frame) => keysIn(scene, frame.key)),
  ];
}

// A lane keeps its place. It only gets longer, together with the others in its pool.
function laneArea(scene: Parts, frame: SceneFrame): Area {
  const { x, y, width, height, upright, key, parent } = frame;
  const inside = around(blocksIn(scene, parent ?? key));
  if (upright) {
    return { x, y, height, width: Math.max(width, inside.x + inside.width + ROOM.side - x) };
  }
  return { x, y, width, height: Math.max(height, inside.y + inside.height + ROOM.side - y) };
}

// A group stays around what is in it.
function withFrames(scene: Scene, moves: Moves): SceneFrame[] {
  const { blocks } = scene;

  function areaOf(frame: SceneFrame): Area {
    return grown(fittedArea(frame), moves[frame.key]?.grow);
  }

  function fittedArea(frame: SceneFrame): Area {
    const own = moves[frame.key] ?? STAYS;
    const moved = { ...frame, ...plus(frame, own) };
    const inside = keysIn(scene, frame.key).slice(1);
    const together =
      inside.every((key) => !moves[key]?.grow) &&
      blocksIn(scene, frame.key).every(({ key }) => {
        const { x, y } = moves[key] ?? STAYS;
        return x === own.x && y === own.y;
      });
    if (frame.kind === "lane") {
      return laneArea(scene, moved);
    }
    if (together) {
      return moved;
    }
    const isIn = ({ parent }: { parent?: string }) => parent === frame.key;
    const known = [...blocks.filter(isIn), ...scene.frames.filter(isIn).map(areaOf)];
    const { x, y, width, height } = around(known);
    return {
      x: x - ROOM.side,
      y: y - ROOM.top,
      width: width + 2 * ROOM.side,
      height: height + ROOM.top + ROOM.side,
    };
  }

  return scene.frames.map((frame) => {
    const { x, y, width, height } = areaOf(frame);
    return { ...frame, x, y, width, height };
  });
}

// The diagram with some of its blocks dragged somewhere else, and the lines after them.
export function withMoves(scene: Scene, moves: Moves): DrawnScene {
  const blocks = scene.blocks.map((block) => {
    const moved = moves[block.key];
    if (!moved) {
      return block;
    }
    return { ...block, ...plus(block, moved) };
  });
  const frames = withFrames({ ...scene, blocks }, moves);
  const before = new Map<string, Area>(
    [...scene.blocks, ...scene.frames].map((area) => [area.key, area]),
  );
  const now = new Map<string, Area>([...blocks, ...frames].map((area) => [area.key, area]));
  const shiftOf = (key = "") => {
    const [from, to] = [before.get(key), now.get(key)];
    if (!from || !to) {
      return STAYS;
    }
    return { x: to.x - from.x, y: to.y - from.y };
  };
  const isResized = (key = "") => {
    const [from, to] = [before.get(key), now.get(key)];
    return from?.width !== to?.width || from?.height !== to?.height;
  };
  const [stay, loose]: [SceneLine[], SceneLine[]] = [[], []];
  for (const line of scene.lines) {
    const [from, to] = [shiftOf(line.from?.key), shiftOf(line.to?.key)];
    const { points, labelAt } = line;
    const resized = isResized(line.from?.key) || isResized(line.to?.key);
    if (resized || from.x !== to.x || from.y !== to.y) {
      loose.push({ ...line, points: undefined, labelAt: undefined });
    } else {
      stay.push({
        ...line,
        points: points?.map((point) => plus(point, from)),
        labelAt: labelAt && plus(labelAt, from),
      });
    }
  }
  const look = lineLook(blocks[0]?.look, true);
  const found = findRoutes({
    lines: loose.filter(({ route }) => route === "elbow"),
    known: stay,
    areas: now,
    obstacles: blocks.flatMap(areasOf),
    sizeOf: (line) => wordsSize(line.label, sizedLook(look, line)),
  });
  const others = loose.filter(({ route }) => route !== "elbow");
  const lines = [...stay, ...found, ...others].flatMap((line): DrawnLine[] => {
    const [source, target] = [now.get(line.from?.key ?? ""), now.get(line.to?.key ?? "")];
    if (line.points) {
      const route = throughPoints(withEndsOnto(line.points, source, target));
      return [{ ...line, ...route, labelAt: line.labelAt ?? route.middle }];
    }
    if (!source || !target || !line.from || !line.to) {
      return [];
    }
    const route = routeOf(line, tiedArea(line.from, source), tiedArea(line.to, target));
    return [{ ...line, ...route, labelAt: route.middle }];
  });
  return { ...scene, blocks, frames, lines };
}
