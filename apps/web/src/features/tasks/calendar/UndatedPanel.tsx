import { X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import type { TaskGroup } from "../task-order.js";
import { useTaskListContext } from "../task-list-context.js";
import { useCalendarContext } from "./calendar-context.js";
import { CalendarTask } from "./CalendarTask.js";

interface UndatedPanelProps {
  // The tasks without a date, in their sections.
  groups: TaskGroup[];
  onGoTo: (day: string) => void;
  onClose: () => void;
}

// Tasks to drag onto a day, with a small calendar to jump to one.
export function UndatedPanel({ groups, onGoTo, onClose }: UndatedPanelProps) {
  const { looseName } = useTaskListContext();
  const { today } = useCalendarContext();
  const shown = groups.filter(({ tasks }) => tasks.length > 0);
  const count = shown.flatMap(({ tasks }) => tasks).length;
  return (
    <aside
      aria-label="Tasks without a date"
      className="absolute inset-y-0 right-0 z-30 w-80 max-w-full space-y-5 overflow-y-auto border-t border-l border-border bg-panel p-4 shadow-xl shadow-black/40 lg:static lg:shrink-0 lg:shadow-none"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">No date ({count})</h2>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="Close tasks without a date"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <Calendar value={null} today={today} onSelect={onGoTo} />
      {count === 0 && <p className="text-sm text-text-muted">Every task has a date.</p>}
      {shown.map(({ section, tasks }) => (
        <section key={section?.id ?? "loose"} className="space-y-2">
          <h3 className="text-xs font-semibold">{section?.name ?? looseName}</h3>
          {tasks.map((task) => (
            <CalendarTask key={task.id} task={task} />
          ))}
        </section>
      ))}
    </aside>
  );
}
