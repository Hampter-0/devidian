import type { LiveVisitor } from "@devidian/shared";
import { useCallback, useSyncExternalStore } from "react";
import { visitorsOf, watchPlace } from "./live-connection.js";

const NOBODY: LiveVisitor[] = [];

// Every page that has this place open, this one included.
export function useVisitors(place: string | undefined) {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!place) {
        return () => undefined;
      }
      return watchPlace(place, { onVisitors: listener });
    },
    [place],
  );
  return useSyncExternalStore(subscribe, () => {
    if (!place) {
      return NOBODY;
    }
    return visitorsOf(place) ?? NOBODY;
  });
}
