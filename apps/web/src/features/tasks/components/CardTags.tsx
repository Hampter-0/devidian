import type { Task } from "@devidian/shared";
import { CardFields } from "../fields/CardFields.js";
import { useTaskListContext } from "../task-list-context.js";
import { LabelChip } from "./LabelChip.js";

// A card's labels and fields, one after the other. Without any it takes no room.
export function CardTags({ task, editing }: { task: Task; editing: boolean }) {
  const { columns } = useTaskListContext();
  return (
    <div className="relative z-10 mt-4 flex flex-wrap gap-1.5 empty:mt-2">
      {columns.includes("labels") &&
        task.labels.map((label) => (
          <LabelChip key={label.id} label={label} className="h-5 px-1 text-xs" />
        ))}
      {!editing && <CardFields task={task} />}
    </div>
  );
}
