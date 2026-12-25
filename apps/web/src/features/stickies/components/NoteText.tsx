import { STICKY_TEXT_MAX } from "@devidian/shared";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useSharedField } from "../../../lib/live/use-shared-field.js";

const PAUSE = 500;

interface NoteTextProps {
  // Others who type in the same note are found here.
  place: string;
  text: string;
  size: number;
  onSave: (text: string) => void;
  // With the text it had at first, and the last one.
  onDone: (before: string, text: string, alone: boolean) => void;
}

// Saves whenever you pause, so others can read along.
export function NoteText({ place, text, size, onSave, onDone }: NoteTextProps) {
  const [before] = useState(text);
  const shared = useSharedField(place, before);
  const { field, text: draft } = shared;
  // What others type, they save themselves.
  const unsaved = useRef(false);
  const [typed, setTyped] = useState(false);

  const save = useEffectEvent(() => {
    if (unsaved.current) {
      unsaved.current = false;
      onSave(draft.slice(0, STICKY_TEXT_MAX));
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      save();
    }, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [draft]);

  useEffect(() => {
    const end = field.current?.value.length ?? 0;
    field.current?.focus({ preventScroll: true });
    field.current?.setSelectionRange(end, end);
  }, [field]);

  function finish() {
    if (unsaved.current) {
      unsaved.current = false;
      onSave(draft.slice(0, STICKY_TEXT_MAX));
    }
    if (typed) {
      onDone(before, draft, shared.isAlone());
      return;
    }
    onDone(draft, draft, shared.isAlone());
  }

  return (
    <textarea
      ref={field}
      aria-label="Text of the note"
      value={draft}
      maxLength={STICKY_TEXT_MAX}
      onChange={(event) => {
        unsaved.current = true;
        setTyped(true);
        shared.change(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          event.currentTarget.blur();
        }
      }}
      onBlur={finish}
      style={{ fontSize: size }}
      className="nodrag nowheel nopan size-full resize-none bg-transparent leading-snug outline-none focus-visible:outline-none"
    />
  );
}
