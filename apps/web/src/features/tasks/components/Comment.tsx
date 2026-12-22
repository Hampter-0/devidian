import type { Story, Task } from "@devidian/shared";
import { useState } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { useTaskListContext } from "../task-list-context.js";
import type { Stories } from "../use-stories.js";
import { AddReaction } from "./AddReaction.js";
import { CommentForm } from "./CommentForm.js";
import { CommentText } from "./CommentText.js";
import { CommentToolbar } from "./CommentToolbar.js";
import { ReactionButton } from "./ReactionButton.js";

export interface CommentProps {
  task: Task;
  story: Story;
  stories: Stories;
  onReply?: () => void;
}

export const commentAnchor = (storyId: string) => `comment-${storyId}`;

export function Comment({ task, story, stories, onReply }: CommentProps) {
  const { userId, urlOf } = useTaskListContext();
  const [editing, setEditing] = useState(false);
  const name = story.author?.name ?? "Someone";
  return (
    <div className="group/comment relative flex gap-2">
      <Avatar name={name} src={story.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1 text-sm/5.5">
        <p className="flex items-baseline pr-24 md:pr-0">
          <span className="truncate font-bold">{name}</span>
          <time
            dateTime={story.createdAt}
            className="shrink-0 text-xs text-text-muted before:whitespace-pre before:content-['_·_']"
          >
            {timeAgo(story.createdAt)}
            {story.editedAt && " (edited)"}
          </time>
        </p>
        {!editing && (
          <p className="break-words whitespace-pre-wrap">
            <CommentText text={story.text} people={stories.people} />
          </p>
        )}
        {editing && (
          <div className="mt-1 flex">
            <CommentForm
              label="Edit comment"
              initial={story.text}
              people={stories.people}
              editing
              onSave={(text) => stories.edit(story, text)}
              onDone={() => {
                setEditing(false);
              }}
            />
          </div>
        )}
        {story.reactions.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {story.reactions.map(({ emoji, userIds }) => (
              <ReactionButton
                key={emoji}
                story={story}
                emoji={emoji}
                stories={stories}
                className="border-border px-1.5"
              >
                <span className="text-xs tabular-nums">{userIds.length}</span>
              </ReactionButton>
            ))}
            <AddReaction story={story} stories={stories} />
          </div>
        )}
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
