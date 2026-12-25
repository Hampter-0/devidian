import { useState, type CSSProperties } from "react";
import { cn } from "../../../lib/cn.js";
import { useCanvasContext } from "./canvas-context.js";

interface EditableTextProps {
  // Of the node or line these are the words of.
  id: string;
  text: string;
  label: string;
  placeholder?: string;
  maxLength: number;
  className?: string;
  style?: CSSProperties;
  // As wide as the words are.
  fits?: boolean;
  onSave: (text: string) => void;
  // Instead of that, when nothing is typed at all.
  onEmpty?: () => void;
}

function TextInput(props: EditableTextProps) {
  const { text, label, maxLength, className, style, fits, onSave, onEmpty } = props;
  const { setEditing } = useCanvasContext();
  const [draft, setDraft] = useState(text);
  return (
    <textarea
      autoFocus
      aria-label={label}
      value={draft}
      maxLength={maxLength}
      rows={draft.split("\n").length}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onFocus={(event) => {
        event.target.select();
      }}
      onBlur={() => {
        setEditing(undefined);
        if (onEmpty && draft.trim() === "") {
          onEmpty();
          return;
        }
        if (draft !== text) {
          onSave(draft);
        }
      }}
      // The browser has its own menu for words.
      onContextMenu={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" || (event.key === "Enter" && (event.ctrlKey || event.metaKey))) {
          // The canvas takes the keys again, which also ends the typing.
          event.preventDefault();
          event.currentTarget.closest<HTMLElement>("[data-canvas]")?.focus({ preventScroll: true });
        }
      }}
      style={style}
      className={cn(
        "nodrag nopan nowheel pointer-events-auto block w-full resize-none overflow-hidden bg-transparent outline-none",
        fits && "field-sizing-content w-auto min-w-6",
        className,
      )}
    />
  );
}

// Words on the canvas, which become a field while you type them.
export function EditableText(props: EditableTextProps) {
  const { id, text, placeholder, className, style } = props;
  const { editing } = useCanvasContext();
  if (editing === id) {
    return <TextInput {...props} />;
  }
  return (
    <div
      style={style}
      className={cn("break-words whitespace-pre-wrap", !text && "opacity-50", className)}
    >
      {text || placeholder}
    </div>
  );
}
