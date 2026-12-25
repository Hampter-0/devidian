import type { Unread } from "@devidian/shared";
import { useEffect, useSyncExternalStore } from "react";
import { watchInbox } from "../../lib/live/live-connection.js";
import { getUnread } from "./inbox.api.js";

const EVERY = 30_000;
const NOTHING: Unread = { count: 0, latest: null };

let unread = NOTHING;
const listeners = new Set<() => void>();

function set(next: Unread) {
  if (next.count === unread.count && next.latest === unread.latest) {
    return;
  }
  unread = next;
  for (const listener of listeners) {
    listener();
  }
}

export function clearUnread() {
  set(NOTHING);
}

export async function refreshUnread() {
  try {
    set(await getUnread());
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

export function useUnread() {
  return useSyncExternalStore(subscribe, () => unread);
}

function refreshWhenVisible() {
  if (document.visibilityState === "visible") {
    void refreshUnread();
  }
}

// Keeps the count current while the app is open, and at once when you come back to it.
export function useUnreadUpdates() {
  useEffect(() => {
    void refreshUnread();
    const timer = setInterval(refreshWhenVisible, EVERY);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const stop = watchInbox(() => void refreshUnread());
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      stop();
    };
  }, []);
}
