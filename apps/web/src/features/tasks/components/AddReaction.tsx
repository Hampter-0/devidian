import type { Story } from "@devidian/shared";
import { SmilePlus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { EmojiPicker } from "../../../components/ui/EmojiPicker.js";
import type { Stories } from "../use-stories.js";

// Any other emoji as an answer to a comment.
export function AddReaction({ story, stories }: { story: Story; stories: Stories }) {
  return (
    <EmojiPicker
      onPick={(emoji) => void stories.react(story, emoji, true)}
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
