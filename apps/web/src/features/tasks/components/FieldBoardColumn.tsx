import { useGradualList } from "../../../lib/use-gradual-list.js";
import type { FieldGroup } from "../task-field-groups.js";
import { CardColumn } from "./CardColumn.js";
import { ColumnHeader } from "./ColumnHeader.js";
import { TaskCard } from "./TaskCard.js";

// A column of a grouped board, such as "High"; the group is no section, so it has no menu.
export function FieldBoardColumn({ group }: { group: FieldGroup }) {
  const { shown, more } = useGradualList(group.tasks);
  return (
    <CardColumn
      id={group.id}
      name={group.title}
      count={group.tasks.length}
      header={
        <ColumnHeader
          columnId={group.id}
          name={group.title}
          count={group.tasks.length}
          heading={<h2 className="min-w-0 truncate text-base font-medium">{group.title}</h2>}
        />
      }
    >
      {shown.map((task, index) => (
        <TaskCard key={task.id} task={task} index={index} />
      ))}
      {more}
    </CardColumn>
  );
}
