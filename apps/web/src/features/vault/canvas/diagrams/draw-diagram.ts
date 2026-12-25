import type { CanvasDiagram } from "@devidian/shared";
import { layoutGraph } from "./elk-layout.js";
import { layoutEntities } from "./entity-layout.js";
import { readEntities } from "./entities.js";
import { readGraph } from "./graph.js";
import { layoutProcess } from "./process-layout.js";
import type { Problem } from "./read-code.js";
import type { Scene } from "./scene.js";
import { layoutSequence } from "./sequence-layout.js";
import { readSequence } from "./sequence.js";
import type { Settings } from "./settings.js";

export interface ReadDiagram {
  settings: Settings;
  problems: Problem[];
  // What is in it, without how it looks. When that changes, what was dragged goes back.
  outline: string;
  layout: () => Promise<Scene>;
}

export function readDiagram(diagram: CanvasDiagram, code: string): ReadDiagram {
  if (diagram === "entities") {
    const model = readEntities(code);
    const names = model.entities.map(({ key }) => key);
    return {
      ...model,
      outline: outlineOf(names, model.relations),
      layout: () => layoutEntities(model),
    };
  }
  if (diagram === "sequence") {
    const model = readSequence(code);
    return { ...model, outline: "", layout: () => Promise.resolve(layoutSequence(model)) };
  }
  const graph = readGraph(code, diagram);
  const names = graph.parts.map(({ key, parent = "" }) => `${parent}/${key}`);
  const outline = outlineOf(
    [graph.settings.direction, graph.settings.layout, ...names],
    graph.lines,
  );
  if (diagram === "process") {
    return { ...graph, outline, layout: () => Promise.resolve(layoutProcess(graph)) };
  }
  return { ...graph, outline, layout: () => layoutGraph(graph, diagram === "architecture") };
}

const outlineOf = (names: string[], lines: { id: string }[]) =>
  [...names, ...lines.map(({ id }) => id)].join("\n");
