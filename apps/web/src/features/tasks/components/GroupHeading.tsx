import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";

interface GroupHeadingProps {
  title: string;
  count?: number;
  collapsed: boolean;
  onToggle: () => void;
  // Buttons after the title.
  actions?: ReactNode;
}

function toggleLabel(collapsed: boolean, title: string) {
  if (collapsed) {
    return `Expand ${title}`;
  }
  return `Collapse ${title}`;
}

// The heading of a group that is not a section, so it has no name to edit.
export function GroupHeading({ title, count, collapsed, onToggle, actions }: GroupHeadingProps) {
  return (
    <div className="group/section mx-6">
      <div className="flex h-14 w-fit items-center gap-1 pl-2 md:sticky md:left-6">
        <button
          type="button"
          aria-label={toggleLabel(collapsed, title)}
          onClick={onToggle}
          className="flex size-6 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-panel-raised hover:text-text"
        >
          <ChevronDown className={cn("size-4 transition-transform", collapsed && "-rotate-90")} />
        </button>
        <h3 className="px-1.75 text-base font-semibold">{title}</h3>
        {count !== undefined && <span className="text-sm text-text-muted">{count}</span>}
        {actions}
      </div>
    </div>
  );
}
