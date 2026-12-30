import type { LivePointer, LiveVisitor } from "@devidian/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { sendPointer, watchPlace } from "./live-connection.js";
import { useVisitors } from "./use-visitors.js";

const EVERY = 50;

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

// Tells the others where you point, no more often than they can see.
export function useTellPointer(place: string | undefined) {
  const latest = useRef<LivePointer>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );
  return useMemo(
    () => (pointer: LivePointer) => {
      if (!place) {
        return;
      }
      latest.current = pointer;
      timer.current ??= setTimeout(() => {
        timer.current = undefined;
        sendPointer(place, latest.current);
      }, EVERY);
    },
    [place],
  );
}
