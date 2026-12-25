import { useLocation } from "@tanstack/react-router";
import { useNodesInitialized, useReactFlow } from "@xyflow/react";
import { useEffect, useRef } from "react";
import { commentAnchor } from "../../../lib/comment-anchor.js";
import { itemAnchor } from "./item-link.js";
import type { FlowNode } from "./canvas-model.js";
import { allOf } from "./comments/threads.js";
import type { CanvasCommentsState } from "./comments/use-canvas-comments.js";
import { FIT } from "./use-fitted-view.js";

interface LinkedPlace {
  nodes: FlowNode[];
  comments: CanvasCommentsState;
  embedded: boolean;
  onLookAround: () => void;
  onSelect: (id: string) => void;
}

// Goes to the part or the comment that the address points at.
export function useLinkedPlace(place: LinkedPlace) {
  const { nodes, comments, embedded, onLookAround, onSelect } = place;
  const hash = useLocation({ select: (location) => location.hash });
  const { fitView, viewportInitialized } = useReactFlow();
  const measured = useNodesInitialized();
  // Without anything on it there is nothing to measure.
  const ready = viewportInitialized && (measured || nodes.length === 0);
  const followed = useRef("");

  useEffect(() => {
    if (!ready || embedded || followed.current === hash) {
      return;
    }
    const node = nodes.find(({ id }) => itemAnchor(id) === hash);
    if (node) {
      followed.current = hash;
      onLookAround();
      onSelect(node.id);
      void fitView({ ...FIT, nodes: [{ id: node.id }] });
      return;
    }
    const thread = comments.threads.find((one) =>
      allOf(one).some(({ id }) => commentAnchor(id) === hash),
    );
    if (thread) {
      followed.current = hash;
      onLookAround();
      comments.show(thread);
    }
  }, [ready, embedded, hash, nodes, comments, onLookAround, onSelect, fitView]);
}
