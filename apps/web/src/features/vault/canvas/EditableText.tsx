import { useState } from "react";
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
  onSave: (text: string) => void;
}

function TextInput({ text, label, maxLength, className, onSave }: EditableTextProps) {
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
        if (draft !== text) {
          onSave(draft);
        }
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" || (event.key === "Enter" && (event.ctrlKey || event.metaKey))) {
          event.currentTarget.blur();
        }
      }}
      className={cn(
        "nodrag nopan nowheel pointer-events-auto block w-full resize-none overflow-hidden bg-transparent outline-none",
        className,
      )}
    />
  );
}

// Words on the canvas, which become a field while you type them.
export function EditableText(props: EditableTextProps) {
  const { id, text, placeholder, className } = props;
  const { editing } = useCanvasContext();
  if (editing === id) {
    return <TextInput {...props} />;
  }
  return (
    <div className={cn("break-words whitespace-pre-wrap", !text && "text-text-muted", className)}>
      {text || placeholder}
    </div>
  );
}
