import { legendArea } from "./legend-place.js";
import { withMoves, type DrawnScene, type Moves } from "./moves.js";
import { around, type Area, type Scene } from "./scene.js";

export interface PlacedScene {
  drawn: DrawnScene;
  legend?: Area;
  // Everything together. Its corner is where the node is on the canvas.
  area: Area;
}

export function placedScene(scene: Scene, moves: Moves): PlacedScene {
  const drawn = withMoves(scene, moves);
  const turns = drawn.lines
    .filter(({ points, path }) => points && path)
    .flatMap(({ points = [] }) => points.map((point) => ({ ...point, width: 0, height: 0 })));
  const parts = around([...drawn.blocks, ...drawn.frames, ...drawn.bars]);
  let area = around([parts, ...(scene.words ?? [])]);
  if (Object.keys(moves).length === 0 && turns.length > 0) {
    area = around([area, around(turns)]);
  }
  if (!scene.legend || scene.legend.items.length === 0) {
    return { drawn, area };
  }
  const legend = legendArea(scene.legend, area);
  return { drawn, legend, area: around([area, legend]) };
}
