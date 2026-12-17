import { Fragment, useState } from "react";
import type { FieldGroup } from "../task-field-groups.js";
import { GroupHeading } from "./GroupHeading.js";
import { SubtaskRows } from "./SubtaskRows.js";
import { TaskRow } from "./TaskRow.js";

// A group such as "High" or "Overdue": a heading and its tasks, without section actions.
export function FieldGroupView({ group }: { group: FieldGroup }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div>
      <GroupHeading
        title={group.title}
        count={group.tasks.length}
        collapsed={collapsed}
        onToggle={() => {
          setCollapsed(!collapsed);
        }}
      />
      {!collapsed && (
        <ul aria-label={`${group.title} tasks`} className="mx-6 border-t border-border">
          {group.tasks.map((task, index) => (
            <Fragment key={task.id}>
              <TaskRow task={task} index={index} />
              <SubtaskRows parent={task} />
            </Fragment>
          ))}
        </ul>
      )}
    </div>
  );
}
