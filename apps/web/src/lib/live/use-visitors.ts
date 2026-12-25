import type { LiveVisitor } from "@devidian/shared";
import { useCallback, useSyncExternalStore } from "react";
import { visitorsOf, watchPlace } from "./live-connection.js";

const NOBODY: LiveVisitor[] = [];

// Every page that has this place open, this one included.
export function useVisitors(place: string) {
  const subscribe = useCallback(
    (listener: () => void) => watchPlace(place, { onVisitors: listener }),
    [place],
  );
  return useSyncExternalStore(subscribe, () => visitorsOf(place) ?? NOBODY);
}
