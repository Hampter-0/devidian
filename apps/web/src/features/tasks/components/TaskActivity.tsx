import type { Story, Task } from "@devidian/shared";
import { ArrowDownUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../../../lib/cn.js";
import { storyName, storyText } from "../story-text.js";
import { useTaskListContext } from "../task-list-context.js";
import type { Stories } from "../use-stories.js";
import { ActivityEvent } from "./ActivityEvent.js";
import { Comment } from "./Comment.js";
import { CommentThread } from "./CommentThread.js";

type Tab = "comments" | "all";

const TABS: [Tab, string][] = [
  ["comments", "Comments"],
  ["all", "All activity"],
];

const PILL =
  "h-7 cursor-pointer rounded-lg px-2 text-xs font-medium text-text-muted hover:text-text";

function orderLabel(newestFirst: boolean) {
  if (newestFirst) {
    return "Newest";
  }
  return "Oldest";
}

// What people put there themselves, rather than what they changed.
const isSaid = ({ kind }: Story) => kind === "comment" || kind === "attached";

// Replies show under the comment they answer.
function ordered(stories: Story[], tab: Tab, newestFirst: boolean) {
  const shown = stories.filter((story) => !story.parentId && (tab === "all" || isSaid(story)));
  if (newestFirst) {
    return shown.reverse();
  }
  return shown;
}

// A link to a comment scrolls to it once the comments are there.
function useLinkedComment(loaded: boolean) {
  useEffect(() => {
    if (loaded && window.location.hash.startsWith("#comment-")) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" });
    }
  }, [loaded]);
}

export function TaskActivity({ task, stories }: { task: Task; stories: Stories }) {
  const { nameOf } = useTaskListContext();
  const [tab, setTab] = useState<Tab>("comments");
  const [newestFirst, setNewestFirst] = useState(false);
  useLinkedComment(stories.stories.length > 0);
  const pinned = stories.stories.filter((story) => story.pinned);
  const maker = nameOf(task.createdById);
  const image = stories.people.find(({ id }) => id === task.createdById)?.image ?? null;
  const created = (
    <ActivityEvent
      name={maker}
      text="created this task"
      at={task.createdAt}
      person={{ name: maker, image }}
    />
  );
  return (
    <section data-part="activity" aria-label="Activity" className="pt-3 print:hidden">
      <div role="tablist" className="flex items-center gap-1 border-b border-border pb-1">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
            }}
            className={cn(
              PILL,
              tab === id && "bg-obsidian-500/20 text-obsidian-300 hover:text-obsidian-300",
            )}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setNewestFirst(!newestFirst);
          }}
          className={cn(PILL, "ml-auto flex items-center gap-1")}
        >
          <ArrowDownUp className="size-3" />
          {orderLabel(newestFirst)}
        </button>
      </div>
      {stories.failed && (
        <p className="pt-2 text-sm text-danger">Something went wrong. Try again in a moment.</p>
      )}
      <ul className="pt-2">
        {pinned.map((story) => (
          <li
            key={story.id}
            aria-label="Pinned comment"
            className="-mx-5 border-l-3 border-warning/40 bg-warning/15 py-2 pr-5 pl-4.25"
          >
            <Comment task={task} story={story} stories={stories} />
          </li>
        ))}
        {!newestFirst && created}
        {ordered(stories.stories, tab, newestFirst).map((story) => {
          if (isSaid(story)) {
            return (
              <CommentThread
                key={story.id}
                task={task}
                story={story}
                stories={stories}
                divided={tab === "all"}
              />
            );
          }
          const name = storyName(story);
          return (
            <ActivityEvent
              key={story.id}
              name={name}
              text={storyText(story)}
              at={story.createdAt}
            />
          );
        })}
        {newestFirst && created}
      </ul>
    </section>
  );
}
