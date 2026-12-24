import { Hash } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface TagListProps {
  tags: string[];
  active: number;
  onPick: (tag: string) => void;
}

// The tags a # can turn into; the text keeps the focus.
export function TagList({ tags, active, onPick }: TagListProps) {
  return (
    <ul role="listbox" aria-label="Tags to use" className="p-1">
      {tags.map((tag, index) => (
        <li
          key={tag}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(tag);
          }}
          className={cn(
            "flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-border/70",
            index === active && "bg-border/70",
          )}
        >
          <Hash className="size-4 shrink-0 text-text-muted" />
          <span className="truncate">{tag}</span>
        </li>
      ))}
    </ul>
  );
}
