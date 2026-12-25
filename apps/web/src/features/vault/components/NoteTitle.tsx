import { NOTE_TITLE_MAX, noteTitleSchema } from "@devidian/shared";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { ApiError } from "../../../lib/api.js";

interface NoteTitleProps {
  title: string;
  autoFocus: boolean;
  className?: string;
  onRename: (title: string) => Promise<void>;
  // Enter goes on to the text.
  onDone: () => void;
}

function failureOf(error: unknown) {
  if (error instanceof ApiError && error.status < 500) {
    return error.message;
  }
  return "Could not rename the note. Try again.";
}

export function NoteTitle({ title, autoFocus, className, onRename, onDone }: NoteTitleProps) {
  const [value, setValue] = useState(title);
  const [seen, setSeen] = useState(title);
  if (seen !== title) {
    setSeen(title);
    // Someone else renamed it; what you are typing here stays.
    if (value === seen) {
      setValue(title);
    }
  }
  const [problem, setProblem] = useState<string>();

  async function keep() {
    const parsed = noteTitleSchema.safeParse(value);
    setProblem(undefined);
    if (value.trim() === "" || parsed.data === title) {
      setValue(title);
      return;
    }
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message);
      return;
    }
    try {
      await onRename(parsed.data);
    } catch (error) {
      setProblem(failureOf(error));
    }
  }

  return (
    <div className="min-w-0 flex-1">
      <input
        autoFocus={autoFocus}
        aria-label="Note name"
        aria-invalid={problem !== undefined}
        maxLength={NOTE_TITLE_MAX}
        value={value}
        onFocus={(event) => {
          if (autoFocus) {
            event.target.select();
          }
        }}
        onChange={(event) => {
          setValue(event.target.value);
        }}
        onBlur={() => void keep()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onDone();
          }
        }}
        className={cn(
          "w-full bg-transparent text-2xl font-semibold tracking-tight outline-none",
          className,
        )}
      />
      {problem && (
        <p role="alert" className="pt-1 text-sm text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
