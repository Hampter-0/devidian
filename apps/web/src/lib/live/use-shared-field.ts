import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Doc } from "yjs";
import { isFromOthers } from "./shared-doc.js";
import { changeBetween, movedCursor } from "./text-changes.js";
import { useSharedDoc } from "./use-shared-doc.js";

const textOf = (doc: Doc) => doc.getText("text");

function apply(doc: Doc, before: string, after: string) {
  const { at, removed, added } = changeBetween(before, after);
  const text = textOf(doc);
  const place = Math.min(at, text.length);
  doc.transact(() => {
    text.delete(place, Math.min(removed, text.length - place));
    text.insert(place, added);
  });
}

// The words in a plain text field that several people can type in at the same moment.
export function useSharedField(place: string, initial: string) {
  const field = useRef<HTMLTextAreaElement>(null);
  const cursor = useRef<[number, number]>(undefined);
  // What is typed before it is clear whether others are in it.
  const [draft, setDraft] = useState(initial);
  const merged = useRef(false);
  const shared = useSharedDoc({
    place,
    mayWrite: true,
    seed: (doc) => {
      textOf(doc).insert(0, initial);
    },
  });
  const doc = shared?.doc;

  const subscribe = useCallback(
    (onChange: () => void) => {
      const listener = (_event: unknown, { origin }: { origin: unknown }) => {
        if (doc && field.current && isFromOthers(origin)) {
          const { value, selectionStart, selectionEnd } = field.current;
          const change = changeBetween(value, textOf(doc).toJSON());
          cursor.current = [movedCursor(selectionStart, change), movedCursor(selectionEnd, change)];
        }
        onChange();
      };
      const text = doc && textOf(doc);
      text?.observe(listener);
      return () => {
        text?.unobserve(listener);
      };
    },
    [doc],
  );
  const together = useSyncExternalStore(subscribe, () => doc && textOf(doc).toJSON());
  const text = together ?? draft;

  useLayoutEffect(() => {
    if (!doc || merged.current) {
      return;
    }
    merged.current = true;
    if (draft !== initial) {
      apply(doc, initial, draft);
    }
  }, [doc, draft, initial]);

  useLayoutEffect(() => {
    if (cursor.current && document.activeElement === field.current) {
      field.current?.setSelectionRange(...cursor.current);
    }
    cursor.current = undefined;
  }, [text]);

  return {
    field,
    text,
    change: (next: string) => {
      if (doc) {
        apply(doc, textOf(doc).toJSON(), next);
        return;
      }
      setDraft(next);
    },
    isAlone: () => (shared?.awareness.getStates().size ?? 1) < 2,
  };
}
