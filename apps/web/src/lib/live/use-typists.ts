import type { Person } from "@devidian/shared";
import { useEffect, useMemo } from "react";
import { tellTyping } from "./live-connection.js";
import { useLiveLine } from "./use-live-line.js";
import { useVisitors } from "./use-visitors.js";

// Who else is typing there, by note or thread. `editing` is the one you are typing in.
export function useTypists(place: string, editing: string | undefined) {
  const visitors = useVisitors(place);
  const line = useLiveLine();

  useEffect(() => {
    if (!editing || !line) {
      return undefined;
    }
    tellTyping(place, editing);
    return () => {
      tellTyping(place, null);
    };
  }, [place, editing, line]);

  return useMemo(() => {
    const typists = new Map<string, Person[]>();
    for (const { id, person, typing } of visitors) {
      if (typing && id !== line) {
        typists.set(typing, [...(typists.get(typing) ?? []), person]);
      }
    }
    return typists;
  }, [visitors, line]);
}
