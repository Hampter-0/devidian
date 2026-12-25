import { SmilePlus } from "lucide-react";
import { Button } from "./Button.js";
import { EmojiPicker } from "./EmojiPicker.js";

// Any other emoji as an answer.
export function AddReaction({ onReact }: { onReact: (emoji: string, on: boolean) => void }) {
  return (
    <EmojiPicker
      onPick={(emoji) => {
        onReact(emoji, true);
      }}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="Add reaction"
          title="Add reaction"
        >
          <SmilePlus />
        </Button>
      }
    />
  );
}
