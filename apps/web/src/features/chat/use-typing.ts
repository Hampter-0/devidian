import { useEffect, useState } from "react";
import { useTypists } from "../../lib/live/use-typists.js";

const PAUSE = 4000;

export const chatPlace = (roomId: string) => `chat:${roomId}`;

// Tells the others you are typing in a chat or thread, until you pause or it is empty again.
export function useTyping(roomId: string, on: string, text: string) {
  const [paused, setPaused] = useState(text);
  const typing = text.trim() !== "" && paused !== text;

  useEffect(() => {
    const timer = setTimeout(() => {
      setPaused(text);
    }, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [text]);

  let editing: string | undefined;
  if (typing) {
    editing = on;
  }
  return useTypists(chatPlace(roomId), editing).get(on) ?? [];
}
