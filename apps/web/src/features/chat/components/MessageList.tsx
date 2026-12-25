import type { ChatPage } from "@devidian/shared";
import { ArrowDown } from "lucide-react";
import { useEffect } from "react";
import { Button } from "../../../components/ui/Button.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { dayLabel, groupMessages } from "../message-groups.js";
import type { Messages } from "../use-messages.js";
import { useNewSince } from "../use-new-since.js";
import { useReading } from "../use-reading.js";
import { useStickToEnd } from "../use-stick-to-end.js";
import { useChat } from "../chat-context.js";
import { MessageDivider } from "./MessageDivider.js";
import { MessageRow } from "./MessageRow.js";
import { RoomStart } from "./RoomStart.js";

interface MessageListProps {
  page: ChatPage;
  list: Messages;
  // The message the address points at.
  messageId: string | undefined;
  // How many you sent since you opened it.
  sent: number;
  editing: string | undefined;
  onEditing: (id: string | undefined) => void;
  onUnread: (messageId: string) => Promise<boolean>;
  onLatest: () => void;
}

const EDGE = 300;

export function MessageList(props: MessageListProps) {
  const { page, list, messageId, sent, editing, onEditing, onUnread, onLatest } = props;
  const { room, userId } = useChat();
  const { messages, older, newer } = page;
  const { since, startAt } = useNewSince(room.readAt, messages.at(-1)?.createdAt);
  const { box, content, atEnd, onScroll, toEnd, letGo } = useStickToEnd({
    first: messages[0]?.id,
    last: messages.at(-1)?.id,
    sent,
  });
  useReading(room.id, messages.at(-1), atEnd && !newer);
  const today = todayIsoDate();
  const isHere = messages.some(({ id }) => id === messageId);

  useEffect(() => {
    if (messageId && isHere) {
      letGo();
      document.getElementById(`message-${messageId}`)?.scrollIntoView({ block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messageId, isHere]);

  function handleScroll() {
    onScroll();
    const at = box.current;
    if (!at) {
      return;
    }
    if (older && at.scrollTop < EDGE) {
      void list.loadOlder();
    }
    if (newer && at.scrollHeight - at.scrollTop - at.clientHeight < EDGE) {
      void list.loadNewer();
    }
  }

  async function markUnread(id: string, createdAt: string) {
    if (await onUnread(id)) {
      startAt(createdAt);
    }
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        onScroll={handleScroll}
        role="log"
        aria-label={`Messages in ${room.name}`}
        tabIndex={-1}
        className="h-full overflow-y-auto outline-none [overflow-anchor:none]"
      >
        <div ref={content} className="flex min-h-full flex-col justify-end pb-3">
          {!older && <RoomStart room={room} />}
          {older && (
            <Button
              variant="ghost"
              size="sm"
              className="mx-auto my-3"
              onClick={() => void list.loadOlder()}
            >
              Show earlier messages
            </Button>
          )}
          {groupMessages(messages, userId, since).map(({ message, day, isFirstNew, follows }) => (
            <div key={message.id}>
              {day && <MessageDivider label={dayLabel(day, today)} />}
              {isFirstNew && <MessageDivider label="New" isNew />}
              <MessageRow
                message={message}
                follows={follows}
                marked={message.id === messageId}
                editing={message.id === editing}
                onEditing={onEditing}
                onUnread={() => void markUnread(message.id, message.createdAt)}
              />
            </div>
          ))}
        </div>
      </div>
      {(newer || !atEnd) && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full shadow-lg shadow-black/40"
          onClick={() => {
            onLatest();
            toEnd();
          }}
        >
          <ArrowDown />
          Latest messages
        </Button>
      )}
    </div>
  );
}
