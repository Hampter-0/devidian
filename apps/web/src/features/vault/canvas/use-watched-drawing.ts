import { useReactFlow } from "@xyflow/react";
import { useWatchedAssistant } from "../../../lib/live/use-watched-assistant.js";
import { useWhenFree } from "../../../lib/live/use-when-free.js";
import type { FlowNode } from "./canvas-model.js";
import { FIT } from "./use-fitted-view.js";

interface WatchedDrawing {
  // Undefined where nobody works together, such as in an embedded canvas.
  place: string | undefined;
  nodes: FlowNode[];
  onLookAround: () => void;
}

// Keeps what an assistant draws in view while it grows.
export function useWatchedDrawing({ place, nodes, onLookAround }: WatchedDrawing) {
  const { fitView } = useReactFlow();
  const work = useWatchedAssistant(place)?.work;
  let node: FlowNode | undefined;
  if (work && "note" in work) {
    node = nodes.find(({ id }) => id === work.drawing);
  }
  const { width, height } = node?.measured ?? {};
  let key: string | undefined;
  if (node && width && height) {
    key = `${node.id} ${String(width)}x${String(height)}`;
  }
  useWhenFree(key, () => {
    if (node) {
      onLookAround();
      void fitView({ ...FIT, nodes: [{ id: node.id }], duration: 200 });
    }
  });
}
