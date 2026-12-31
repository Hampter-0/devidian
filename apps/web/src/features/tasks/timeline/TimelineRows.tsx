import type { Task } from "@devidian/shared";
import { useGradualList } from "../../../lib/use-gradual-list.js";
import { ROW_HEIGHT } from "./timeline-days.js";
import { TimelineRow } from "./TimelineRow.js";

interface TimelineRowsProps {
  tasks: Task[];
  days: string[];
  dayWidth: number;
  // Whether there is a column with their names.
  named: boolean;
}

// The rows of one section.
export function TimelineRows({ tasks, days, dayWidth, named }: TimelineRowsProps) {
  const { shown, more } = useGradualList(tasks, { as: "div", itemHeight: ROW_HEIGHT });
  return (
    <div role="list">
      {shown.map((task) => (
        <TimelineRow key={task.id} task={task} days={days} dayWidth={dayWidth} named={named} />
      ))}
      {more}
    </div>
  );
}
