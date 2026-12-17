import { taskRef, type Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { FieldValueEditor } from "../fields/FieldValueEditor.js";
import { fieldIdOf, type Column } from "../use-list-options.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { DueDateField } from "./DueDateField.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { ProjectCell } from "./ProjectCell.js";
import { TaskVisibility } from "./TaskVisibility.js";
import { cellShown } from "./task-columns.js";

// A custom field shows on the tasks of the project it belongs to.
function FieldCell({ task, fieldId }: { task: Task; fieldId: string }) {
  const { fieldsFor } = useTaskListContext();
  const field = fieldsFor(task.projectKey).find(({ id }) => id === fieldId);
  if (!field) {
    return null;
  }
  return <FieldValueEditor task={task} field={field} />;
}

function Cell({ task, column }: { task: Task; column: Column }) {
  const { actions, peopleFor } = useTaskListContext();
  const ref = taskRef(task.projectKey, task.number);
  const fieldId = fieldIdOf(column);
  if (fieldId) {
    return <FieldCell task={task} fieldId={fieldId} />;
  }
  if (column === "assignees") {
    return (
      <AssigneePicker
        className="w-full px-1.5"
        assignees={task.assignees}
        people={peopleFor(task.projectKey)}
        taskRef={ref}
        onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
      />
    );
  }
  if (column === "due") {
    return (
      <DueDateField
        className="w-full"
        dueDate={task.dueDate}
        completed={task.completed}
        taskRef={ref}
        onChange={(dueDate) => void actions.update(task, { dueDate })}
      />
    );
  }
  if (column === "priority") {
    return (
      <PriorityPicker
        className="w-full"
        priority={task.priority}
        taskRef={ref}
        showName
        onChange={(priority) => void actions.update(task, { priority })}
      />
    );
  }
  if (column === "projects") {
    return <ProjectCell task={task} />;
  }
  return (
    <div className="flex min-w-0 items-center gap-1.5 px-2.5 text-xs text-text-muted">
      <TaskVisibility task={task} />
    </div>
  );
}

// The cells after the name, one per shown column; empty on the row that adds a task.
export function TaskCells({ task }: { task?: Task }) {
  const { columns } = useTaskListContext();
  return (
    <>
      {columns.map((column) => (
        <div key={column} className={cn("min-w-0 p-0.5", cellShown(column))}>
          {task && <Cell task={task} column={column} />}
        </div>
      ))}
      <div aria-hidden className="hidden md:block" />
    </>
  );
}
