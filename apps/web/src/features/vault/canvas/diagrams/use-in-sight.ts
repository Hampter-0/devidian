import { useNodesInitialized, useReactFlow } from "@xyflow/react";
import { useEffect, useRef } from "react";

// As wide as the panel with the code, and as high as it is on a small screen.
const BESIDE = "460px";
const HALF = "55%";

interface InSight {
  id: string;
  width: number | undefined;
  height: number | undefined;
  code: string;
}

// Moves the canvas so that the panel is not over the diagram it belongs to. Once someone starts
// writing, the canvas stays where it is.
export function useInSight({ id, width, height, code }: InSight) {
  const { fitView } = useReactFlow();
  const ready = useNodesInitialized();
  const first = useRef(code);

  useEffect(() => {
    if (!ready || !width || !height || code !== first.current) {
      return;
    }
    let padding = { top: "80px", right: BESIDE, bottom: "80px", left: "80px" };
    if (window.innerWidth < 640) {
      padding = { top: "64px", right: "16px", bottom: HALF, left: "72px" };
    }
    void fitView({ nodes: [{ id }], padding, maxZoom: 1 } as Parameters<typeof fitView>[0]);
  }, [ready, id, width, height, code, fitView]);
}
