import type { Task } from "@devidian/shared";
import { useId } from "react";
import { cn } from "../../../lib/cn.js";
import { spanOf } from "../calendar/calendar-dates.js";
import { dependencyPath } from "./dependency-path.js";
import { placeOf, ROW_HEIGHT } from "./timeline-days.js";

interface DependencyLinesProps {
  // Every task in sight with the middle of its row.
  rows: { task: Task; y: number }[];
  days: string[];
  dayWidth: number;
}

// Lines from a task to the ones that wait for it; red when one starts before it can.
export function DependencyLines({ rows, days, dayWidth }: DependencyLinesProps) {
  const marker = useId();
  const byId = new Map(rows.map((row) => [row.task.id, row]));
  const lines = rows.flatMap(({ task, y }) =>
    task.blockedBy.flatMap(({ id }) => {
      const before = byId.get(id);
      const [own, other] = [spanOf(task), before && spanOf(before.task)];
      const [to, from] = [own && placeOf(own, days), other && placeOf(other, days)];
      if (!before || !own || !other || !to || !from) {
        return [];
      }
      const path = dependencyPath(
        { x: (from.start + from.count) * dayWidth, y: before.y },
        { x: to.start * dayWidth, y },
        ROW_HEIGHT,
      );
      const late = own.start < other.end && !before.task.completed;
      return [{ key: `${id}-${task.id}`, path, late }];
    }),
  );
  if (lines.length === 0) {
    return null;
  }
  const kinds = [
    { id: `${marker}-late`, className: "fill-danger" },
    { id: `${marker}-usual`, className: "fill-text-muted" },
  ];
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full">
      <defs>
        {kinds.map(({ id, className }) => (
          <marker
            key={id}
            id={id}
            viewBox="0 0 8 8"
            refX={8}
            refY={4}
            markerWidth={7}
            markerHeight={7}
            orient="auto"
          >
            <path d="M0 0L8 4L0 8Z" className={className} />
          </marker>
        ))}
      </defs>
      {lines.map(({ key, path, late }) => {
        let end = `url(#${marker}-usual)`;
        if (late) {
          end = `url(#${marker}-late)`;
        }
        return (
          <path
            key={key}
            d={path}
            data-dependency={key}
            data-late={late || undefined}
            markerEnd={end}
            className={cn("fill-none stroke-text-muted stroke-[1.5]", late && "stroke-danger")}
          />
        );
      })}
    </svg>
  );
}
