import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { NAMES } from "./TimelineRow.js";
import { ROW_HEIGHT } from "./timeline-days.js";

interface NewTimelineTaskProps {
  onAdd: (title: string) => Promise<void>;
  onDone: () => void;
}

// A row to type a new task in; it stays for the next one.
export function NewTimelineTask({ onAdd, onDone }: NewTimelineTaskProps) {
  const [title, setTitle] = useState("");

  function add() {
    const words = title.trim();
    setTitle("");
    if (words) {
      void onAdd(words);
    }
  }

  return (
    <div className="flex" style={{ height: ROW_HEIGHT }}>
      <div className={cn(NAMES, "w-72 pr-2 pl-4 md:w-64 md:pl-8")}>
        <input
          autoFocus
          aria-label="New task"
          placeholder="Name of the task"
          maxLength={500}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              add();
            }
            if (event.key === "Escape") {
              onDone();
            }
          }}
          onBlur={() => {
            add();
            onDone();
          }}
          className="w-full bg-transparent text-sm outline-none placeholder:text-text-muted"
        />
      </div>
    </div>
  );
}
