import type { ChatMessage } from "@devidian/shared";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ApiError } from "../../lib/api.js";
import { watchChats } from "../../lib/live/live-connection.js";
import { getThread } from "./chat.api.js";

// A message with the replies under it, oldest first; null when it is gone.
export function useThread(roomId: string, id: string) {
  const [messages, setMessages] = useState<ChatMessage[] | null>();
  const [failed, setFailed] = useState(false);
  const asked = useRef(0);

  async function refresh() {
    asked.current += 1;
    const question = asked.current;
    let next: ChatMessage[] | null | undefined;
    try {
      next = await getThread(roomId, id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        next = null;
      }
    }
    if (question !== asked.current) {
      return;
    }
    setFailed(next === undefined);
    if (next !== undefined) {
      setMessages(next);
    }
  }

  const follow = useEffectEvent((changed: string | undefined) => {
    if (changed === undefined || changed === roomId) {
      void refresh();
    }
  });
  useEffect(() => {
    queueMicrotask(() => {
      follow(undefined);
    });
    return watchChats((changed) => {
      follow(changed);
    });
  }, [roomId, id]);

  return { messages, failed, refresh };
}
