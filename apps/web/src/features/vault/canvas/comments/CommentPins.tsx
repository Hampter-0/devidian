import type { FlowNode } from "../canvas-model.js";
import { DraftPin } from "./DraftPin.js";
import { ThreadPin } from "./ThreadPin.js";
import { placeOfSpot } from "./threads.js";
import type { CanvasCommentsState, CanvasTalk } from "./use-canvas-comments.js";

interface CommentPinsProps {
  comments: CanvasCommentsState;
  talk: CanvasTalk;
  nodes: FlowNode[];
}

// What people say, at its place on the canvas. Resolved comments only show from the list.
export function CommentPins({ comments, talk, nodes }: CommentPinsProps) {
  const { threads, openId, draft, hidden } = comments;
  const shown = threads.filter(({ first }) => first.id === openId || (!hidden && !first.resolved));
  return (
    <>
      {shown.map((thread) => (
        <ThreadPin
          key={thread.first.id}
          thread={thread}
          comments={comments}
          talk={talk}
          nodes={nodes}
        />
      ))}
      {draft && (
        <DraftPin
          at={placeOfSpot(draft, nodes)}
          talk={talk}
          spot={draft}
          onClose={() => {
            comments.setDraft(undefined);
          }}
        />
      )}
    </>
  );
}
