import type { Story, Task } from "@devidian/shared";
import { Paperclip } from "lucide-react";
import { useState } from "react";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { PersonName } from "../../../components/ui/PersonName.js";
import { ReactionBar } from "../../../components/ui/ReactionBar.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { commentAnchor } from "../../../lib/comment-anchor.js";
import { StoryFile } from "../files/StoryFile.js";
import { useTaskFiles } from "../files/use-task-files.js";
import { useTaskListContext } from "../task-list-context.js";
import type { Stories } from "../use-stories.js";
import { CommentForm } from "./CommentForm.js";
import { CommentToolbar } from "./CommentToolbar.js";

export interface CommentProps {
  task: Task;
  story: Story;
  stories: Stories;
  onReply?: () => void;
}

export function Comment({ task, story, stories, onReply }: CommentProps) {
  const { userId, urlOf } = useTaskListContext();
  const { open } = useTaskFiles();
  const [editing, setEditing] = useState(false);
  const attached = story.kind === "attached";
  const name = story.author?.name ?? "Someone";
  return (
    <div className="group/comment relative flex gap-2">
      <Avatar name={name} src={story.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1 text-sm/5.5">
        <p className="flex items-baseline pr-24 md:pr-0">
          <PersonName person={story.author} className="font-bold" />
          {attached && (
            <span className="ml-1 flex shrink-0 items-center gap-1 self-center">
              <Paperclip aria-hidden className="size-3.5 text-text-muted" />
              added
            </span>
          )}
          <time
            dateTime={story.createdAt}
            className="shrink-0 text-xs text-text-muted before:whitespace-pre before:content-['_-_']"
          >
            {timeAgo(story.createdAt)}
            {story.editedAt && " (edited)"}
          </time>
        </p>
        {!editing && !attached && story.text !== "" && (
          <RichText
            text={story.text}
            people={stories.people}
            onImage={(id, image) => {
              open({ id, name: image });
            }}
          />
        )}
        {editing && (
          <div className="mt-1 flex">
            <CommentForm
              label="Edit comment"
              initial={story.text}
              people={stories.people}
              editing
              hasFiles={story.attachments.length > 0}
              onSave={(comment) => stories.edit(story, comment)}
              onDone={() => {
                setEditing(false);
              }}
            />
          </div>
        )}
        {story.attachments.map((file) => (
          <StoryFile key={file.id} file={file} menu={!attached} />
        ))}
        <ReactionBar
          reactions={story.reactions}
          userId={userId}
          people={stories.people}
          onReact={(emoji, on) => void stories.react(story, emoji, on)}
        />
      </div>
      {!editing && (
        <CommentToolbar
          story={story}
          mine={story.author?.id === userId}
          url={`${urlOf(task)}#${commentAnchor(story.id)}`}
          stories={stories}
          onReply={onReply}
          onEdit={() => {
            setEditing(true);
          }}
        />
      )}
    </div>
  );
}
