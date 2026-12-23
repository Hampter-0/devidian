import type { Story, Task } from "@devidian/shared";
import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { commentAnchor } from "../comment-anchor.js";
import type { Stories } from "../use-stories.js";
import { Comment } from "./Comment.js";
import { CommentForm } from "./CommentForm.js";

interface CommentThreadProps {
  task: Task;
  story: Story;
  stories: Stories;
  // Between other activity a line sets comments apart.
  divided: boolean;
}

// The comment box at the bottom would otherwise cover a reply that opens behind it.
function bringIntoView(box: HTMLElement | null) {
  box?.scrollIntoView({ block: "nearest" });
}

const isLinked = (story: Story) => window.location.hash === `#${commentAnchor(story.id)}`;

// A comment with the replies under it.
export function CommentThread({ task, story, stories, divided }: CommentThreadProps) {
  const [replying, setReplying] = useState(false);
  const replies = stories.stories.filter(({ parentId }) => parentId === story.id);
  function reply() {
    setReplying(true);
  }
  return (
    <li
      id={commentAnchor(story.id)}
      className={cn(
        "relative -mx-5 scroll-my-4 px-5 py-2",
        isLinked(story) && "bg-obsidian-500/15",
        story.pinned &&
          "before:absolute before:inset-y-0 before:left-0 before:w-0.75 before:bg-warning/40",
      )}
    >
      {divided && <span aria-hidden className="mb-2 block h-px bg-border" />}
      <Comment
        task={task}
        story={story}
        stories={stories}
        onReply={(story.kind === "comment" && reply) || undefined}
      />
      {(replies.length > 0 || replying) && (
        <div className="mt-2 ml-3 space-y-3 border-l border-border pl-5">
          {replies.map((item) => (
            <div
              key={item.id}
              id={commentAnchor(item.id)}
              className={cn(
                "scroll-my-4",
                isLinked(item) && "-mx-2 rounded bg-obsidian-500/15 px-2",
              )}
            >
              <Comment task={task} story={item} stories={stories} onReply={reply} />
            </div>
          ))}
          {replying && (
            <div ref={bringIntoView} className="relative flex">
              <CommentForm
                label="Reply"
                people={stories.people}
                onSave={(comment) => stories.add(comment, story.id)}
                onDone={() => {
                  setReplying(false);
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close reply"
                className="absolute top-1.5 right-1.5 size-7 bg-panel"
                onClick={() => {
                  setReplying(false);
                }}
              >
                <X />
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
