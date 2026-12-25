import { useNodesInitialized, useReactFlow } from "@xyflow/react";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { FlowNode } from "./canvas-model.js";

// Leaves room for the bars that lie over the canvas.
export const FIT = {
  padding: { top: "64px", right: "28px", bottom: "76px", left: "76px" },
  maxZoom: 1,
} as const;
// The name of a figure is above it.
const FIT_EMBEDDED = {
  padding: { top: "40px", right: "16px", bottom: "16px", left: "16px" },
  maxZoom: 1,
} as const;

function diagramSizes(nodes: FlowNode[]) {
  return nodes
    .filter(({ type }) => type === "diagram")
    .map(({ measured }) => `${String(measured?.width)}x${String(measured?.height)}`)
    .join();
}

// Shows the whole canvas when it opens and when it gets more or less room, until someone looks
// around or changes something themself.
interface FittedView {
  root: RefObject<HTMLElement | null>;
  nodes: FlowNode[];
  changed: boolean;
  embedded: boolean;
}

export function useFittedView({ root, nodes, changed, embedded }: FittedView) {
  const { fitView } = useReactFlow();
  // Tables and code get their size from what is in them, so this waits until they have one.
  const measured = useNodesInitialized();
  // A diagram only gets its real size once it is drawn.
  const sizes = diagramSizes(nodes);
  const own = useRef(false);

  useEffect(() => {
    if (changed) {
      own.current = true;
    }
  }, [changed]);

  useEffect(() => {
    const element = root.current;
    if (!measured || !element) {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        if (own.current) {
          return;
        }
        if (embedded) {
          void fitView(FIT_EMBEDDED);
          return;
        }
        void fitView(FIT);
      });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [measured, sizes, root, embedded, fitView]);

  return useCallback(() => {
    own.current = true;
  }, []);
}
