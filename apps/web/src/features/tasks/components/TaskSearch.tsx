import { Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";

interface TaskSearchProps {
  query: string;
  onChange: (query: string) => void;
}

// Finds tasks in this view by name or id; Escape clears and closes it.
export function TaskSearch({ query, onChange }: TaskSearchProps) {
  const [open, setOpen] = useState(query !== "");

  function close() {
    onChange("");
    setOpen(false);
  }

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="icon"
        aria-label="Search tasks"
        className="size-8"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Search />
      </Button>
    );
  }
  return (
    <div className="flex h-8 items-center gap-1 rounded-lg border border-obsidian-500 pl-2 [&_svg]:size-4">
      <Search className="text-text-muted" />
      <input
        // Opening the search is asking to type in it.
        autoFocus
        aria-label="Search tasks"
        placeholder="Search tasks"
        value={query}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            close();
          }
        }}
        className="w-40 bg-transparent text-sm outline-none placeholder:text-text-muted"
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Close search"
        className="size-7"
        onClick={close}
      >
        <X />
      </Button>
    </div>
  );
}
