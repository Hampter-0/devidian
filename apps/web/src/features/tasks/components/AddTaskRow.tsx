import { useState, type KeyboardEvent } from "react";
import { cn } from "../../../lib/cn.js";
import { taskColumns } from "./task-columns.js";

interface AddTaskRowProps {
  onAdd: (title: string) => Promise<void>;
  onDone: () => void;
}

// Enter saves the task and starts the next line; an empty line goes away.
export function AddTaskRow({ onAdd, onDone }: AddTaskRowProps) {
  const [title, setTitle] = useState("");

  async function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      onDone();
      return;
    }
    if (event.key !== "Enter" || !title.trim()) {
      return;
    }
    setTitle("");
    await onAdd(title.trim());
  }

  async function handleBlur() {
    onDone();
    if (title.trim()) {
      await onAdd(title.trim());
    }
  }

  return (
    <li className={cn("h-9", taskColumns)}>
      <div className="flex min-w-0 items-center gap-2 pr-1 pl-14">
        <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-text-muted/70" aria-hidden>
          <circle cx="10" cy="10" r="9.25" strokeWidth="1.5" stroke="currentColor" fill="none" />
        </svg>
        <span className="hidden w-12 shrink-0 sm:block" />
        <input
          autoFocus
          aria-label="New task name"
          placeholder="Write a task name"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          onKeyDown={(event) => void handleKeyDown(event)}
          onBlur={() => void handleBlur()}
          className="min-w-0 flex-1 rounded border border-obsidian-500 bg-transparent px-1.5 py-0.5 text-sm outline-none placeholder:text-text-muted"
        />
      </div>
      <span className="hidden md:block" />
      <span />
      <span className="hidden md:block" />
    </li>
  );
}
