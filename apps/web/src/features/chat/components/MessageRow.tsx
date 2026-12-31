import type { ChatMessage } from "@devidian/shared";
import { Trash2 } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { PersonName } from "../../../components/ui/PersonName.js";
import { PollCard } from "../../../components/ui/polls/PollCard.js";
import { ReactionBar } from "../../../components/ui/ReactionBar.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { cn } from "../../../lib/cn.js";
import { changedHere } from "../../../lib/live/live-connection.js";
import { useChat } from "../chat-context.js";
import { MessageComposer } from "./MessageComposer.js";
import { MessageFiles } from "./MessageFiles.js";
import { MessageTask } from "./MessageTask.js";
import { MessageTime } from "./MessageTime.js";
import { MessageToolbar } from "./MessageToolbar.js";
import { ThreadLink } from "./ThreadLink.js";

interface MessageRowProps {
  message: ChatMessage;
  // Goes on from the one above it, so it needs no name.
  follows: boolean;
  // The one the address points at.
  marked: boolean;
  editing: boolean;
  onEditing: (id: string | undefined) => void;
  onUnread?: () => void;
  // Off in the thread itself.
  threads?: boolean;
}

export function MessageRow(props: MessageRowProps) {
  const { message, follows, marked, editing, onEditing, onUnread, threads = true } = props;
  const { room, userId, people, nameable, react, edit } = useChat();
  const name = message.author?.name ?? "Someone who left";
  function stopEditing() {
    onEditing(undefined);
  }
  return (
    <article
      id={`message-${message.id}`}
      aria-label={`Message from ${name}`}
      className={cn(
        "group/message relative flex gap-3 px-4 py-1 hover:bg-white/3 md:px-6",
        !follows && "mt-2",
        marked && "bg-obsidian-500/12 hover:bg-obsidian-500/15",
      )}
    >
      <div className="flex w-8 shrink-0 justify-center">
        {!follows && <Avatar name={name} src={message.author?.image} className="mt-0.5" />}
        {follows && (
          <MessageTime
            message={message}
            className="mt-1 text-[10px] opacity-0 group-hover/message:opacity-100"
          />
        )}
      </div>
      <div className="min-w-0 flex-1 pr-14 text-sm/5.5 md:pr-0">
        {!follows && (
          <p className="flex items-baseline gap-2">
            <PersonName person={message.author} fallback={name} className="font-bold" />
            <MessageTime message={message} />
          </p>
        )}
        {message.deleted && (
          <p className="flex items-center gap-1.5 text-text-muted italic">
            <Trash2 aria-hidden className="size-3.5" />
            This message was deleted
          </p>
        )}
        {editing && (
          <div className="my-1 flex">
            <MessageComposer
              roomId={room.id}
              label="Edit message"
              placeholder="Edit message"
              people={nameable}
              initial={message.text}
              autoFocus
              hasFiles={message.files.length > 0 || message.poll !== null}
              onCancel={stopEditing}
              onSave={async (written) => {
                const saved = await edit(message, written);
                if (saved) {
                  stopEditing();
                }
                return saved;
              }}
            />
          </div>
        )}
        {!editing && message.text !== "" && (
          <div className={cn(message.editedAt && "[&_.rich-text>:last-child]:inline-block")}>
            <RichText text={message.text} people={nameable} />
            {message.editedAt && <span className="text-[11px] text-text-muted">(edited)</span>}
          </div>
        )}
        <MessageFiles message={message} />
        {message.poll && (
          <PollCard
            poll={message.poll}
            className="my-1.5"
            onChanged={() => {
              changedHere(room.id);
            }}
          />
        )}
        {message.task && <MessageTask task={message.task} />}
        <ReactionBar
          reactions={message.reactions}
          userId={userId}
          people={people}
          onReact={(emoji, on) => {
            react(message, emoji, on);
          }}
        />
        {threads && <ThreadLink message={message} />}
      </div>
      {!editing && !message.deleted && (
        <MessageToolbar
          message={message}
          onUnread={onUnread}
          onEdit={() => {
            onEditing(message.id);
          }}
        />
      )}
    </article>
  );
}
