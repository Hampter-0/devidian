import { Fragment } from "react";
import { useGradualList } from "../../../lib/use-gradual-list.js";
import type { FieldGroup } from "../task-field-groups.js";
import { useTaskListContext } from "../task-list-context.js";
import { GroupHeading } from "./GroupHeading.js";
import { SubtaskRows } from "./SubtaskRows.js";
import { ROW_HEIGHT } from "./row-highlight.js";
import { TaskRow } from "./TaskRow.js";

// A group such as "High" or "Overdue": a heading and its tasks, without section actions.
export function FieldGroupView({ group }: { group: FieldGroup }) {
  const { folding } = useTaskListContext();
  const { shown, more } = useGradualList(group.tasks, { itemHeight: ROW_HEIGHT });
  const collapsed = folding.isFolded(group.id);
  return (
    <div>
      <GroupHeading
        title={group.title}
        count={group.tasks.length}
        collapsed={collapsed}
        onToggle={() => {
          folding.toggle(group.id);
        }}
      />
      {!collapsed && (
        <ul aria-label={`${group.title} tasks`} className="mx-6 border-t border-border">
          {shown.map((task, index) => (
            <Fragment key={task.id}>
              <TaskRow task={task} index={index} />
              <SubtaskRows parent={task} />
            </Fragment>
          ))}
          {more}
        </ul>
      )}
    </div>
  );
}
