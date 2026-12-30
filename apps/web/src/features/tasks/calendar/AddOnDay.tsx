import { Plus } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { useCalendarContext } from "./calendar-context.js";
import { longDay } from "./calendar-days.js";

export function AddOnDay({ day, className }: { day: string; className?: string }) {
  const { startAdding } = useCalendarContext();
  return (
    <button
      type="button"
      aria-label={`Add task on ${longDay(day)}`}
      onClick={(event) => {
        event.stopPropagation();
        startAdding(day);
      }}
      className={cn(
        "flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap text-text-muted hover:bg-panel-raised hover:text-text",
        className,
      )}
    >
      <Plus className="size-3.5 shrink-0" />
      <span className="hidden @min-[6rem]:inline">Add task</span>
    </button>
  );
}
