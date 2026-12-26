import type { CommentSpot, Person } from "@devidian/shared";
import { useReactFlow } from "@xyflow/react";
import { useMemo, useState } from "react";
import { showToast } from "../../../../components/ui/toasts.js";
import type { NoteCommentsState } from "../../use-note-comments.js";
import type { FlowNode } from "../canvas-model.js";
import { placeOfSpot, threadsOf, type CommentThread } from "./threads.js";

// What a canvas needs to show what people say about it.
export interface CanvasTalk {
  state: NoteCommentsState;
  people: Person[];
  mayWrite: boolean;
  // Who is looking.
  me: { name: string; image?: string | null };
}

export function useCanvasComments(talk: CanvasTalk | undefined, nodes: FlowNode[]) {
  const flow = useReactFlow();
  const [openId, setOpenId] = useState<string>();
  const [draft, setDraft] = useState<CommentSpot>();
  const [listing, setListing] = useState(false);
  const [hidden, setHidden] = useState(false);
  const comments = talk?.state.comments;
  const threads = useMemo(() => threadsOf(comments ?? []), [comments]);

  return {
    threads,
    openId,
    draft,
    listing,
    hidden,
    toggle: () => {
      setHidden(!hidden);
      if (hidden) {
        showToast("Comments are shown");
      } else {
        showToast("Comments are hidden");
      }
    },
    setDraft,
    setListing,
    // Leaves it alone when another one was opened meanwhile.
    close: (id: string) => {
      setOpenId((before) => {
        if (before === id) {
          return undefined;
        }
        return before;
      });
    },
    open: (id: string) => {
      setDraft(undefined);
      setOpenId(id);
    },
    show: ({ first, spot }: CommentThread) => {
      const { x, y } = placeOfSpot(spot, nodes);
      setDraft(undefined);
      setOpenId(first.id);
      void flow.setCenter(x, y, { zoom: Math.max(flow.getZoom(), 0.5) });
    },
  };
}

export type CanvasCommentsState = ReturnType<typeof useCanvasComments>;
