import { useState } from "react";
import type { NewSince } from "./message-groups.js";
import { useLooking } from "./use-looking.js";

// Where the new messages start. It stays there while you look, and moves once you were away.
export function useNewSince(readAt: string, lastAt: string | undefined) {
  const looking = useLooking();
  const [state, setState] = useState({ looking: false, readAt, until: lastAt });
  if (state.looking !== looking) {
    let until: string | undefined;
    if (looking) {
      until = lastAt;
    }
    setState({ looking, readAt, until });
  }
  const since: NewSince = state;
  return {
    since,
    // For when you mark a message as not read yet.
    startAt: (createdAt: string) => {
      const before = new Date(Date.parse(createdAt) - 1).toISOString();
      setState({ looking, readAt: before, until: undefined });
    },
  };
}
