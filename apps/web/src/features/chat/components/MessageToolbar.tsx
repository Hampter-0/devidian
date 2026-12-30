import { canDeleteFrom, type ChatMessage, type SessionUser } from "@devidian/shared";
import { getRouteApi } from "@tanstack/react-router";
import { MessageSquareText, MoreHorizontal } from "lucide-react";
import { AddReaction } from "../../../components/ui/AddReaction.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { ReactionButton } from "../../../components/ui/ReactionButton.js";
import { useChat, type ChatActions } from "../chat-context.js";
import { messageUrl } from "../message-url.js";

const app = getRouteApi("/_app");
const QUICK = ["👍", "👀", "🙌"];

interface MessageToolbarProps {
  message: ChatMessage;
  onEdit: () => void;
  // Left out in a thread, which has no place of its own to be read up to.
  onUnread?: () => void;
}

function menuItems(props: MessageToolbarProps, chat: ChatActions, me: SessionUser) {
  const { message, onEdit, onUnread } = props;
  const { askDelete, askTask, openThread } = chat;
  const items: DropdownMenuItem[] = [
    {
      label: "Copy link",
      onSelect: () => void navigator.clipboard.writeText(messageUrl(message)),
    },
  ];
  if (!message.task) {
    items.unshift({
      label: "Make a task",
      onSelect: () => {
        askTask(message);
      },
    });
  }
  if (!message.parentId) {
    items.unshift({
      label: "Reply in thread",
      onSelect: () => {
        openThread(message.id);
      },
    });
  }
  if (onUnread) {
    items.push({ label: "Mark as unread", onSelect: onUnread });
  }
  if (message.author?.id === me.id) {
    items.unshift({ label: "Edit message", onSelect: onEdit });
  }
  if (canDeleteFrom(me, message.author?.id)) {
    items.push({
      label: "Delete message",
      danger: true,
      onSelect: () => {
        askDelete(message);
      },
    });
  }
  return items;
}

// Shows over a message under the pointer; a small screen always has the short version.
export function MessageToolbar(props: MessageToolbarProps) {
  const { message } = props;
  const chat = useChat();
  const { user } = app.useRouteContext();
  const react = (emoji: string, on: boolean) => {
    chat.react(message, emoji, on);
  };
  return (
    <div className="absolute top-0.5 right-1 z-10 flex items-center rounded-lg border-border bg-panel group-hover/message:opacity-100 has-focus-visible:opacity-100 has-data-[state=open]:opacity-100 md:-top-3.5 md:right-3 md:border md:p-0.5 md:opacity-0">
      <span className="hidden gap-0.5 md:flex">
        {QUICK.map((emoji) => (
          <ReactionButton
            key={emoji}
            emoji={emoji}
            reactions={message.reactions}
            userId={chat.userId}
            people={chat.people}
            onReact={react}
          />
        ))}
      </span>
      <AddReaction onReact={react} />
      {!message.parentId && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Reply in thread"
          title="Reply in thread"
          className="hidden size-7 md:inline-flex"
          onClick={() => {
            chat.openThread(message.id);
          }}
        >
          <MessageSquareText />
        </Button>
      )}
      <DropdownMenu
        align="end"
        items={menuItems(props, chat, user)}
        trigger={
          <Button variant="ghost" size="icon" aria-label="Message actions" className="size-7">
            <MoreHorizontal />
          </Button>
        }
      />
    </div>
  );
}
