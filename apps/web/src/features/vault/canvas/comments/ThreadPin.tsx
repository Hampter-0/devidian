import type { CommentSpot } from "@devidian/shared";
import { useReactFlow } from "@xyflow/react";
import { useRef, useState, type PointerEvent } from "react";
import type { FlowNode } from "../canvas-model.js";
import type { Place } from "../sketch-path.js";
import { Pin } from "./Pin.js";
import { PinPopover } from "./PinPopover.js";
import { PinPreview } from "./PinPreview.js";
import { PlacedPin } from "./PlacedPin.js";
import { ThreadCard } from "./ThreadCard.js";
import { placeOfSpot, spotAt, type CommentThread } from "./threads.js";
import type { CanvasCommentsState, CanvasTalk } from "./use-canvas-comments.js";

// As far as a hand shakes while clicking.
const STEADY = 4;

interface ThreadPinProps {
  thread: CommentThread;
  comments: CanvasCommentsState;
  talk: CanvasTalk;
  nodes: FlowNode[];
}

// A comment at its place. It can be dragged somewhere else.
export function ThreadPin({ thread, comments, talk, nodes }: ThreadPinProps) {
  const { first, replies, spot } = thread;
  const { screenToFlowPosition } = useReactFlow();
  const [dragged, setDragged] = useState<Place>();
  // Where it was let go of, until that is saved.
  const [dropped, setDropped] = useState<CommentSpot>();
  const [hovered, setHovered] = useState(false);
  const justDragged = useRef(false);
  const label = `Comment of ${first.author?.name ?? "Someone"}`;
  const open = first.id === comments.openId;
  const at = dragged ?? placeOfSpot(dropped ?? spot, nodes);

  function close() {
    comments.close(first.id);
  }

  async function drop(place: Place) {
    const next = spotAt(place, nodes);
    setDropped(next);
    await talk.state.place(first.id, next);
    setDropped(undefined);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    justDragged.current = false;
    if (event.button !== 0 || !talk.mayWrite) {
      return;
    }
    const pin = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY };
    const from = screenToFlowPosition(start);
    let last: Place | undefined;
    pin.setPointerCapture(event.pointerId);

    function move({ clientX, clientY }: globalThis.PointerEvent) {
      if (!last && Math.hypot(clientX - start.x, clientY - start.y) < STEADY) {
        return;
      }
      const now = screenToFlowPosition({ x: clientX, y: clientY });
      last = { x: at.x + now.x - from.x, y: at.y + now.y - from.y };
      setDragged(last);
    }
    function stop() {
      pin.removeEventListener("pointermove", move);
      pin.removeEventListener("pointerup", stop);
      pin.removeEventListener("pointercancel", stop);
      setDragged(undefined);
      if (last) {
        justDragged.current = true;
        void drop(last);
      }
    }
    pin.addEventListener("pointermove", move);
    pin.addEventListener("pointerup", stop);
    pin.addEventListener("pointercancel", stop);
  }

  return (
    <PlacedPin at={at}>
      <PinPopover
        label={label}
        open={open}
        onOpenChange={(next) => {
          if (justDragged.current) {
            justDragged.current = false;
            return;
          }
          if (next) {
            comments.open(first.id);
            return;
          }
          close();
        }}
        pin={
          <Pin
            label={label}
            comment={first}
            replies={replies.length}
            onPointerDown={startDrag}
            onPointerEnter={({ pointerType }) => {
              setHovered(pointerType === "mouse");
            }}
            onPointerLeave={() => {
              setHovered(false);
            }}
          />
        }
      >
        <ThreadCard thread={thread} talk={talk} onClose={close} />
      </PinPopover>
      {hovered && !open && !dragged && <PinPreview comment={first} people={talk.people} />}
    </PlacedPin>
  );
}
