import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { commentAnchor } from "../../lib/comment-anchor.js";
import type { NoteCommentsState } from "./use-note-comments.js";

// Opens the canvas when the address points at a comment on it.
export function useLinkedDrawing(
  { comments }: NoteCommentsState,
  shown: boolean,
  onShow: () => void,
) {
  const hash = useLocation({ select: (location) => location.hash });
  const followed = useRef("");

  useEffect(() => {
    if (!comments || followed.current === hash) {
      return;
    }
    followed.current = hash;
    const linked = comments.find(({ id }) => commentAnchor(id) === hash);
    if (linked && (linked.spot ?? linked.replyToId) && !shown) {
      onShow();
    }
  }, [comments, hash, shown, onShow]);
}
