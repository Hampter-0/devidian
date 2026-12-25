import { STICKY_TEXT_MAX } from "@devidian/shared";
import { useEffect, useRef, useState } from "react";

const PAUSE = 500;

interface NoteTextProps {
  text: string;
  size: number;
  onSave: (text: string) => void;
  // With the text it had at first, and the last one.
  onDone: (before: string, text: string) => void;
}

// Saves whenever you pause, so others can read along.
export function NoteText({ text, size, onSave, onDone }: NoteTextProps) {
  const [before] = useState(text);
  const [draft, setDraft] = useState(text);
  const field = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({ draft, saved: text, onSave });

  useEffect(() => {
    latest.current.draft = draft;
    latest.current.onSave = onSave;
  });

  function save() {
    const { current } = latest;
    if (current.draft !== current.saved) {
      current.saved = current.draft;
      current.onSave(current.draft);
    }
  }

  useEffect(() => {
    const timer = setTimeout(save, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [draft]);

  useEffect(() => {
    const end = field.current?.value.length ?? 0;
    field.current?.focus({ preventScroll: true });
    field.current?.setSelectionRange(end, end);
  }, []);

  return (
    <textarea
      ref={field}
      aria-label="Text of the note"
      value={draft}
      maxLength={STICKY_TEXT_MAX}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          event.currentTarget.blur();
        }
      }}
      onBlur={() => {
        save();
        onDone(before, draft);
      }}
      style={{ fontSize: size }}
      className="nodrag nowheel nopan size-full resize-none bg-transparent leading-snug outline-none focus-visible:outline-none"
    />
  );
}
