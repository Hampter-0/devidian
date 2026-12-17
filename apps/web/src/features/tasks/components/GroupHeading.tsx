import { ChevronDown } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface GroupHeadingProps {
  title: string;
  count?: number;
  collapsed: boolean;
  onToggle: () => void;
}

function toggleLabel(collapsed: boolean, title: string) {
  if (collapsed) {
    return `Expand ${title}`;
  }
  return `Collapse ${title}`;
}

// The heading of a group that is not a section, so it has no name to edit or menu.
export function GroupHeading({ title, count, collapsed, onToggle }: GroupHeadingProps) {
  return (
    <div className="mx-6 mt-6 mb-1 flex h-10 items-center gap-1">
      <button
        type="button"
        aria-label={toggleLabel(collapsed, title)}
        onClick={onToggle}
        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-panel-raised hover:text-text"
      >
        <ChevronDown className={cn("size-4 transition-transform", collapsed && "-rotate-90")} />
      </button>
      <h3 className="text-base font-semibold">{title}</h3>
      {count !== undefined && <span className="text-sm text-text-muted">{count}</span>}
    </div>
  );
}
