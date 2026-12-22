import { ArrowLeftToLine } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { COLUMN_SURFACE } from "./column-surface.js";
import { ON_HEADING } from "./SectionActions.js";

interface ColumnHeaderProps extends ComponentProps<"div"> {
  columnId: string;
  name: string;
  count: number;
  // The name as text, or as a field to rename it.
  heading: ReactNode;
}

// The block above a board column: name, number of cards, a button to fold it and more in `children`.
export function ColumnHeader(props: ColumnHeaderProps) {
  const { columnId, name, count, heading, children, ...rest } = props;
  const { folding } = useTaskListContext();
  return (
    <div
      {...rest}
      className={cn(COLUMN_SURFACE, "group/section flex h-12 shrink-0 items-center gap-0.5 px-3")}
    >
      {heading}
      <span className="mr-auto pl-2 text-sm text-text-muted tabular-nums">{count}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Collapse ${name}`}
        title="Collapse group"
        className={ON_HEADING}
        onClick={() => {
          folding.toggle(columnId);
        }}
      >
        <ArrowLeftToLine />
      </Button>
      {children}
    </div>
  );
}
