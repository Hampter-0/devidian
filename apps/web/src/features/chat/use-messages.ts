import type { ChatPage, ChatPageQuery } from "@devidian/shared";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { watchChats } from "../../lib/live/live-connection.js";
import { getMessages } from "./chat.api.js";

const PAGE = 50;
const MOST = 500;

interface Start {
  // The message to open the chat at.
  messageId: string | undefined;
  unread: number;
}

function firstQuery({ messageId, unread }: Start): Partial<ChatPageQuery> {
  if (messageId) {
    return { around: messageId, limit: PAGE };
  }
  return { limit: Math.min(MOST, Math.max(PAGE, unread + 10)) };
}

// What is shown, asked for again.
function sameQuery({ messages, newer }: ChatPage): Partial<ChatPageQuery> {
  const [first] = messages;
  if (!first) {
    return { limit: PAGE };
  }
  const middle = messages[Math.floor(messages.length / 2)];
  if (newer && middle) {
    return { around: middle.id, limit: Math.min(MOST, Math.max(PAGE, messages.length)) };
  }
  return { from: first.id, limit: MOST };
}

// The part of a chat that is on the screen. It follows what others do.
export function useMessages(roomId: string, start: Start) {
  const [page, setPage] = useState<ChatPage>();
  const [failed, setFailed] = useState(false);
  const shown = useRef<ChatPage>(undefined);
  const queue = useRef(Promise.resolve());
  const waiting = useRef(false);

  // One after the other, as each goes on from what the one before it showed.
  function run(work: () => Promise<ChatPage | undefined>) {
    const next = queue.current.then(async () => {
      try {
        const result = await work();
        if (result) {
          shown.current = result;
          setPage(result);
        }
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
    queue.current = next;
    return next;
  }

  function refresh() {
    if (waiting.current) {
      return queue.current;
    }
    waiting.current = true;
    return run(() => {
      waiting.current = false;
      return getMessages(
        roomId,
        sameQuery(shown.current ?? { messages: [], older: false, newer: false }),
      );
    });
  }

  function open(messageId: string | undefined) {
    return run(() => getMessages(roomId, firstQuery({ messageId, unread: 0 })));
  }

  const begin = useEffectEvent(() => {
    void run(() => getMessages(roomId, firstQuery(start)));
  });
  const follow = useEffectEvent((changed: string | undefined) => {
    if (changed === undefined || changed === roomId) {
      void refresh();
    }
  });

  useEffect(() => {
    begin();
    return watchChats((changed) => {
      follow(changed);
    });
  }, [roomId]);

  return {
    page,
    failed,
    refresh,
    open,
    isShown: (id: string) => page?.messages.some((message) => message.id === id) ?? false,
    loadOlder: () =>
      run(async () => {
        const now = shown.current;
        const [first] = now?.messages ?? [];
        if (!now?.older || !first) {
          return undefined;
        }
        const { messages, older } = await getMessages(roomId, { before: first.id, limit: PAGE });
        return { ...now, older, messages: [...messages, ...now.messages] };
      }),
    loadNewer: () =>
      run(async () => {
        const now = shown.current;
        const last = now?.messages.at(-1);
        if (!now?.newer || !last) {
          return undefined;
        }
        const { messages, newer } = await getMessages(roomId, { after: last.id, limit: PAGE });
        return { ...now, newer, messages: [...now.messages, ...messages] };
      }),
  };
}

export type Messages = ReturnType<typeof useMessages>;
