import type { CommentSpot } from "@devidian/shared";
import { Alert } from "../../../../components/ui/Alert.js";
import type { Place } from "../sketch-path.js";
import { Pin } from "./Pin.js";
import { PinPopover } from "./PinPopover.js";
import { PlacedPin } from "./PlacedPin.js";
import { ShortCommentForm } from "./ShortCommentForm.js";
import type { CanvasTalk } from "./use-canvas-comments.js";

interface DraftPinProps {
  at: Place;
  spot: CommentSpot;
  talk: CanvasTalk;
  onClose: () => void;
}

// A comment that is being written.
export function DraftPin({ at, spot, talk, onClose }: DraftPinProps) {
  const { state, people } = talk;
  return (
    <PlacedPin at={at} corner>
      <PinPopover
        label="New comment"
        open
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
        pin={<Pin label="New comment" />}
      >
        <ShortCommentForm
          label="Comment"
          hint="Add a comment. @ to mention"
          autoFocus
          people={people}
          onSave={async (text) => {
            const saved = await state.addAt(spot, text);
            if (saved) {
              onClose();
            }
            return saved;
          }}
        />
        {state.failed && (
          <div className="pt-3">
            <Alert>Could not add your comment. Try again.</Alert>
          </div>
        )}
      </PinPopover>
    </PlacedPin>
  );
}
