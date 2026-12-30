import { canDeleteFrom, type Story } from "@devidian/shared";
import { getRouteApi } from "@tanstack/react-router";
import { MessageCircle, MoreHorizontal } from "lucide-react";
import { AddReaction } from "../../../components/ui/AddReaction.js";
import { ReactionButton } from "../../../components/ui/ReactionButton.js";
import { useTaskListContext } from "../task-list-context.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { useTaskFiles, type TaskFiles } from "../files/use-task-files.js";
import type { Stories } from "../use-stories.js";

const app = getRouteApi("/_app");
const QUICK = ["👍", "👀", "🙌"];

interface CommentToolbarProps {
  story: Story;
  mine: boolean;
  // The address that leads to this comment.
  url: string;
  stories: Stories;
  onReply?: () => void;
  onEdit: () => void;
}

function pinItem(story: Story, stories: Stories): DropdownMenuItem {
  if (story.pinned) {
    return { label: "Unpin from top", onSelect: () => void stories.pin(story, false) };
  }
  return { label: "Pin to top", onSelect: () => void stories.pin(story, true) };
}

function menuItems(
  { story, mine, url, stories, onEdit }: CommentToolbarProps,
  { askDelete }: TaskFiles,
  mayDelete: boolean,
): DropdownMenuItem[] {
  const pin = pinItem(story, stories);
  const copy = {
    label: "Copy comment link",
    onSelect: () => void navigator.clipboard.writeText(url),
  };
  const [file] = story.attachments;
  if (story.kind === "attached" && file) {
    const remove = () => {
      askDelete(file);
    };
    return [pin, copy, { label: "Delete attachment", danger: true, onSelect: remove }];
  }
  const items: DropdownMenuItem[] = [pin, copy];
  if (mine) {
    items.splice(1, 0, { label: "Edit comment", onSelect: onEdit });
  }
  if (mayDelete) {
    const remove = () => void stories.remove(story);
    items.push({ label: "Delete comment", danger: true, onSelect: remove });
  }
  return items;
}

// Shows over a comment under the pointer; a small screen always has the short version.
export function CommentToolbar(props: CommentToolbarProps) {
  const { story, stories, onReply } = props;
  const files = useTaskFiles();
  const { userId } = useTaskListContext();
  const { user } = app.useRouteContext();
  const mayDelete = canDeleteFrom(user, story.author?.id);
  const react = (emoji: string, on: boolean) => void stories.react(story, emoji, on);
  return (
    <div className="absolute -top-0.5 right-0 z-10 flex items-center rounded-lg border-border bg-panel group-hover/comment:opacity-100 has-focus-visible:opacity-100 has-data-[state=open]:opacity-100 md:border md:p-0.5 md:opacity-0">
      <span className="hidden gap-0.5 md:flex">
        {QUICK.map((emoji) => (
          <ReactionButton
            key={emoji}
            emoji={emoji}
            reactions={story.reactions}
            userId={userId}
            people={stories.people}
            onReact={react}
          />
        ))}
      </span>
      <AddReaction onReact={react} />
      {onReply && (
        <Button
          variant="ghost"
          size="sm"
          aria-label="Reply"
          className="h-7 px-2 text-xs md:mx-0.5 md:rounded-none md:border-x md:border-border"
          onClick={onReply}
        >
          <MessageCircle className="size-3.5!" />
          <span className="hidden md:inline">Reply</span>
        </Button>
      )}
      <DropdownMenu
        align="end"
        items={menuItems(props, files, mayDelete)}
        trigger={
          <Button variant="ghost" size="icon" aria-label="Comment actions" className="size-7">
            <MoreHorizontal />
          </Button>
        }
      />
    </div>
  );
}
