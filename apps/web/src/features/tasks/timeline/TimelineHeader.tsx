import { memo } from "react";
import { cn } from "../../../lib/cn.js";
import { parseIsoDate } from "../../../lib/iso-date.js";
import { monthLabel } from "../calendar/calendar-days.js";
import type { TimelineZoom } from "../use-list-options.js";
import { DAY_WIDTH, monthsIn } from "./timeline-days.js";

interface TimelineHeaderProps {
  days: string[];
  today: string;
  zoom: TimelineZoom;
}

const EVERY: Record<TimelineZoom, number> = { weeks: 1, months: 7, quarters: 14 };

// The months, and under them the days or the first day of every week.
export const TimelineHeader = memo(function TimelineHeader(props: TimelineHeaderProps) {
  const { days, today, zoom } = props;
  const width = DAY_WIDTH[zoom];
  const every = EVERY[zoom];
  return (
    <div className="text-xs text-text-muted">
      <div className="flex h-7">
        {monthsIn(days).map(({ day, count }) => (
          <div
            key={day}
            style={{ width: count * width }}
            className="shrink-0 border-l border-border pt-1.5"
          >
            <span className="sticky left-34 px-2 font-medium whitespace-nowrap text-text md:left-66">
              {count * width > 60 && monthLabel(day)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex h-7">
        {days
          .filter((_, index) => index % every === 0)
          .map((day) => (
            <div
              key={day}
              style={{ width: every * width }}
              className="flex shrink-0 items-center justify-center"
            >
              <span
                className={cn(
                  "flex h-5 min-w-5 items-center justify-center rounded-full px-1 tabular-nums",
                  day === today && "bg-obsidian-500 text-on-accent",
                )}
              >
                {parseIsoDate(day).getDate()}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
});
