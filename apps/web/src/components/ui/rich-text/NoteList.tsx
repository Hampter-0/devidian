import { FileText } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface NoteListProps {
  label: string;
  titles: string[];
  active: number;
  onPick: (title: string) => void;
}

// The notes a [[ can turn into; the text keeps the focus.
export function NoteList({ label, titles, active, onPick }: NoteListProps) {
  return (
    <ul role="listbox" aria-label={label} className="p-1">
      {titles.map((title, index) => (
        <li
          key={title}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(title);
          }}
          className={cn(
            "flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-border/70",
            index === active && "bg-border/70",
          )}
        >
          <FileText className="size-4 shrink-0 text-text-muted" />
          <span className="truncate">{title}</span>
        </li>
      ))}
    </ul>
  );
}
