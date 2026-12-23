import { useCalendarContext } from "./calendar-context.js";
import { WEEKDAYS } from "./calendar-days.js";
import { MonthWeek } from "./MonthWeek.js";
import { useMonthScroll } from "./use-month-scroll.js";

interface MonthGridProps {
  // The week on top when it opens.
  start: string;
  // The month whose days stand out.
  month: string;
  onMonth: (month: string) => void;
}

export function MonthGrid({ start, month, onMonth }: MonthGridProps) {
  const { weekends } = useCalendarContext();
  const { scroller, weeks, onScroll } = useMonthScroll(start, onMonth);
  const names = WEEKDAYS.slice(0, 5 + 2 * Number(weekends));
  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className="relative min-h-0 min-w-0 flex-1 overflow-auto [overflow-anchor:none]"
    >
      <div className="min-w-[32rem]">
        <div
          data-weekdays
          aria-hidden
          className="sticky top-0 z-30 flex border-b border-border bg-bg"
        >
          {names.map((name) => (
            <span key={name} className="flex-1 px-3 py-1.5 text-xs font-medium text-text-muted">
              {name}
            </span>
          ))}
        </div>
        {weeks.map((monday) => (
          <MonthWeek key={monday} monday={monday} month={month} />
        ))}
      </div>
    </div>
  );
}
