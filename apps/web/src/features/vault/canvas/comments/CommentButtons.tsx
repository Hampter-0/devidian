import { MessageCirclePlus, MessagesSquare } from "lucide-react";
import { CanvasButton } from "../CanvasButton.js";
import type { CanvasCommentsState } from "./use-canvas-comments.js";

interface CommentButtonsProps {
  comments: CanvasCommentsState;
  mayWrite: boolean;
  // Whether the next click places a comment.
  placing: boolean;
  onPlace: () => void;
}

export function CommentButtons({ comments, mayWrite, placing, onPlace }: CommentButtonsProps) {
  const open = comments.threads.filter(({ first }) => !first.resolved).length;
  return (
    <>
      {mayWrite && (
        <CanvasButton label="Add a comment (C)" aria-pressed={placing} onClick={onPlace}>
          <MessageCirclePlus />
        </CanvasButton>
      )}
      <CanvasButton
        label="All comments"
        aria-pressed={comments.listing}
        className="w-auto min-w-9 gap-1 px-2 text-xs"
        onClick={() => {
          comments.setListing(!comments.listing);
        }}
      >
        <MessagesSquare />
        {open > 0 && open}
      </CanvasButton>
    </>
  );
}
