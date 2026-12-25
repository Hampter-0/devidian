import type { ChatRoom } from "@devidian/shared";
import { useEffect, useSyncExternalStore } from "react";
import { watchChats } from "../../lib/live/live-connection.js";
import { listRooms } from "./chat.api.js";

const EVERY = 60_000;

let rooms: ChatRoom[] | undefined;
let asked = 0;
const listeners = new Set<() => void>();

function set(next: ChatRoom[] | undefined) {
  rooms = next;
  for (const listener of listeners) {
    listener();
  }
}

export function clearRooms() {
  asked += 1;
  set(undefined);
}

export async function refreshRooms() {
  asked += 1;
  const question = asked;
  try {
    const next = await listRooms();
    // A later answer knows more.
    if (question === asked) {
      set(next);
    }
  } catch {
    // Offline or signed out; the next round tries again.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Every chat you are in; undefined until they are loaded.
export function useRooms() {
  return useSyncExternalStore(subscribe, () => rooms);
}

export function useUnreadMessages() {
  return (useRooms() ?? [])
    .filter(({ muted }) => !muted)
    .reduce((sum, { unread }) => sum + unread, 0);
}

function refreshWhenVisible() {
  if (document.visibilityState === "visible") {
    void refreshRooms();
  }
}

// Keeps the chats current while the app is open. Guests have none.
export function useRoomUpdates(on: boolean) {
  useEffect(() => {
    if (!on) {
      return undefined;
    }
    void refreshRooms();
    const timer = setInterval(refreshWhenVisible, EVERY);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const stop = watchChats(() => void refreshRooms());
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      stop();
    };
  }, [on]);
}
