import type { Canvas } from "@devidian/shared";
import { figureName } from "../note-view.js";

export function figuresIn({ nodes }: Canvas) {
  const names = nodes.filter(({ kind }) => kind === "group").map(({ text }) => figureName(text));
  return [...new Set(names)].filter(Boolean);
}

// A figure with everything in it as a canvas of its own; undefined when there is none by that name.
export function figureIn({ nodes, edges }: Canvas, name: string): Canvas | undefined {
  const wanted = figureName(name).toLowerCase();
  const figure = nodes.find(
    ({ kind, text }) => kind === "group" && figureName(text).toLowerCase() === wanted,
  );
  if (!figure) {
    return undefined;
  }
  const inside = nodes.filter(({ parentId }) => parentId === figure.id);
  const ids = new Set([figure, ...inside].map(({ id }) => id));
  return {
    nodes: [figure, ...inside],
    edges: edges.filter(({ source, target }) => ids.has(source) && ids.has(target)),
  };
}
