import type { ChatMessage } from "@devidian/shared";
import { useEffect, useEffectEvent, useRef } from "react";
import { readRoom } from "./chat.api.js";
import { refreshRooms } from "./rooms.js";
import { useLooking } from "./use-looking.js";

// Marks a chat or thread as read once its last message is in view of someone who is there.
export function useReading(roomId: string, last: ChatMessage | undefined, inView: boolean) {
  const looking = useLooking();
  const told = useRef<string>(undefined);
  const id = last?.id;

  const tell = useEffectEvent(async (messageId: string) => {
    if (told.current === messageId) {
      return;
    }
    told.current = messageId;
    try {
      await readRoom(roomId, { messageId });
      await refreshRooms();
    } catch {
      told.current = undefined;
    }
  });

  useEffect(() => {
    if (id && inView && looking) {
      void tell(id);
    }
  }, [id, inView, looking]);
}
