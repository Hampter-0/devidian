import type { LivePointer, LiveVisitor } from "@devidian/shared";
import { useEffect, useMemo, useState } from "react";
import { watchPlace } from "./live-connection.js";
import { useVisitors } from "./use-visitors.js";

export interface ShownPointer extends LiveVisitor {
  at: NonNullable<LivePointer>;
}

// Where the others on a board point, by the page they have open.
export function usePointers(place: string): ShownPointer[] {
  const visitors = useVisitors(place);
  const [pointers, setPointers] = useState<Record<string, LivePointer>>({});
  useEffect(
    () =>
      watchPlace(place, {
        onPointer: (id, pointer) => {
          setPointers((all) => ({ ...all, [id]: pointer }));
        },
      }),
    [place],
  );
  return useMemo(
    () =>
      visitors.flatMap((visitor) => {
        const at = pointers[visitor.id] ?? visitor.at;
        if (!at) {
          return [];
        }
        return [{ ...visitor, at }];
      }),
    [visitors, pointers],
  );
}
