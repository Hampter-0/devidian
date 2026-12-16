import { Plus } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

interface AddTaskRowProps {
  onAdd: (title: string) => Promise<void>;
}

// Like Asana: Enter adds the task and leaves the field ready for the next one.
export function AddTaskRow({ onAdd }: AddTaskRowProps) {
  const [title, setTitle] = useState("");

  async function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setTitle("");
      return;
    }
    if (event.key !== "Enter" || !title.trim()) {
      return;
    }
    setTitle("");
    await onAdd(title.trim());
  }

  return (
    <li className="flex items-center gap-2 px-2 py-1.5">
      <Plus className="size-5 shrink-0 text-text-muted" />
      <input
        aria-label="Add task"
        placeholder="Add task…"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
        }}
        onKeyDown={(event) => void handleKeyDown(event)}
        className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-text-muted focus:border-obsidian-500"
      />
    </li>
  );
}
