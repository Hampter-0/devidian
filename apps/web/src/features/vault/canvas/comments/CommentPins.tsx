import type { FlowNode } from "../canvas-model.js";
import { DraftPin } from "./DraftPin.js";
import { Pin } from "./Pin.js";
import { PinPopover } from "./PinPopover.js";
import { PlacedPin } from "./PlacedPin.js";
import { ThreadCard } from "./ThreadCard.js";
import { placeOfSpot } from "./threads.js";
import type { CanvasCommentsState, CanvasTalk } from "./use-canvas-comments.js";

interface CommentPinsProps {
  comments: CanvasCommentsState;
  talk: CanvasTalk;
  nodes: FlowNode[];
}

// What people say, at its place on the canvas. Resolved comments only show from the list.
export function CommentPins({ comments, talk, nodes }: CommentPinsProps) {
  const { threads, openId, draft } = comments;
  const shown = threads.filter(({ first }) => !first.resolved || first.id === openId);
  return (
    <>
      {shown.map((thread) => {
        const { first, replies } = thread;
        const label = `Comment of ${first.author?.name ?? "Someone"}`;
        const close = () => {
          comments.close(first.id);
        };
        return (
          <PlacedPin key={first.id} at={placeOfSpot(thread.spot, nodes)}>
            <PinPopover
              label={label}
              open={first.id === openId}
              onOpenChange={(open) => {
                if (open) {
                  comments.open(first.id);
                  return;
                }
                close();
              }}
              pin={<Pin label={label} comment={first} replies={replies.length} />}
            >
              <ThreadCard thread={thread} talk={talk} onClose={close} />
            </PinPopover>
          </PlacedPin>
        );
      })}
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
