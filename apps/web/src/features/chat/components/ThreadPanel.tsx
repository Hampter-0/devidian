import type { ChatMessage } from "@devidian/shared";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { useChat } from "../chat-context.js";
import { changedHere } from "../../../lib/live/live-connection.js";
import { sendMessage } from "../chat.api.js";
import { lastOwn } from "../last-own.js";
import { dayLabel, groupMessages } from "../message-groups.js";
import type { WrittenMessage } from "../use-composer.js";
import { useReading } from "../use-reading.js";
import { useStickToEnd } from "../use-stick-to-end.js";
import { useThread } from "../use-thread.js";
import { MessageDivider } from "./MessageDivider.js";
import { MessageRow } from "./MessageRow.js";
import { RoomComposer } from "./RoomComposer.js";

interface ThreadPanelProps {
  id: string;
  messageId: string | undefined;
}

// A message with the replies to it, next to the chat.
export function ThreadPanel({ id, messageId }: ThreadPanelProps) {
  const { room, userId, openThread } = useChat();
  const { messages, failed, refresh } = useThread(room.id, id);
  const list: ChatMessage[] = messages ?? [];
  const [editing, setEditing] = useState<string>();
  const [sent, setSent] = useState(0);
  const { box, content, atEnd, onScroll, letGo } = useStickToEnd({
    first: list[0]?.id,
    last: list.at(-1)?.id,
    sent,
  });
  useReading(room.id, list.at(-1), atEnd);
  const isHere = list.some((message) => message.id === messageId);
  const today = todayIsoDate();

  useEffect(() => {
    if (messageId && isHere) {
      letGo();
      box.current?.querySelector(`#message-${messageId}`)?.scrollIntoView({ block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messageId, isHere]);

  async function send(written: WrittenMessage) {
    try {
      await sendMessage(room.id, { ...written, parentId: id });
    } catch {
      return false;
    }
    changedHere(room.id);
    await refresh();
    setSent(sent + 1);
    return true;
  }

  return (
    <aside
      aria-label="Thread"
      className="fixed inset-0 z-30 flex flex-col bg-bg md:static md:z-auto md:w-100 md:max-w-1/2 md:shrink-0 md:border-l md:border-border"
    >
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4 md:px-6">
        <h2 className="text-sm font-semibold">Thread</h2>
        <span className="truncate text-xs text-text-muted">{room.name}</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close thread"
          className="-mr-2 ml-auto size-8"
          onClick={() => {
            openThread(undefined);
          }}
        >
          <X />
        </Button>
      </header>
      {failed && (
        <div className="px-4 pt-3">
          <Alert>Could not load the thread. Try again.</Alert>
        </div>
      )}
      {messages === null && (
        <p className="px-6 pt-6 text-sm text-text-muted">This message isn't there any more.</p>
      )}
      <div ref={box} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto pb-3">
        <div ref={content}>
          {groupMessages(list, userId).map(({ message, day, follows }) => (
            <div key={message.id}>
              {day && <MessageDivider label={dayLabel(day, today)} />}
              <MessageRow
                message={message}
                follows={follows}
                marked={message.id === messageId}
                editing={message.id === editing}
                onEditing={setEditing}
                threads={false}
              />
            </div>
          ))}
        </div>
      </div>
      {messages && (
        <RoomComposer
          key={id}
          threadId={id}
          onSend={send}
          onEditLast={() => {
            setEditing(lastOwn(list, userId)?.id);
          }}
        />
      )}
    </aside>
  );
}
