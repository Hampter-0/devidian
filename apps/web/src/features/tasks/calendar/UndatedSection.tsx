import type { Task } from "@devidian/shared";
import { useGradualList } from "../../../lib/use-gradual-list.js";
import { CalendarTask } from "./CalendarTask.js";

// The tasks of one section that have no date.
export function UndatedSection({ name, tasks }: { name: string; tasks: Task[] }) {
  const { shown, more } = useGradualList(tasks, { as: "div" });
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold">{name}</h3>
      {shown.map((task) => (
        <CalendarTask key={task.id} task={task} />
      ))}
      {more}
    </section>
  );
}
