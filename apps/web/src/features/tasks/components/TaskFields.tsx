import { taskRef, type Task } from "@devidian/shared";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { NO_DATES } from "../dates/date-changes.js";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskActions } from "../use-task-list.js";
import { SprintPicker } from "../sprints/SprintPicker.js";
import { useOpenSprints } from "../sprints/use-open-sprints.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { DependenciesField } from "./DependenciesField.js";
import { DueDateField } from "./DueDateField.js";
import { EstimatePicker } from "./EstimatePicker.js";
import { LabelPicker } from "./LabelPicker.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { ReminderBell } from "./ReminderBell.js";
import { SectionField } from "./SectionField.js";

function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} className="size-7" onClick={onClick}>
      <X />
    </Button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div data-part={label.toLowerCase()} className="flex items-start gap-4">
      <span className="w-28 shrink-0 py-1.5 text-sm text-text-muted">{label}</span>
      <div className="flex min-h-8 min-w-0 flex-1 items-center gap-1">{children}</div>
    </div>
  );
}

// What is known about the task besides its texts: who, when, and how much.
export function TaskFields({ task, actions }: { task: Task; actions: TaskActions }) {
  const context = useTaskListContext();
  const ref = taskRef(task.projectKey, task.number);
  const sprints = useOpenSprints(task.projectKey, context.sprints);
  const showsSprint = !task.parentId && (sprints.length > 0 || task.sprint !== null);
  return (
    <div className="space-y-2">
      <Field label="Assignees">
        <AssigneePicker
          className="-ml-1"
          assignees={task.assignees}
          people={context.peopleFor(task.projectKey)}
          taskRef={ref}
          showName
          onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
        />
        {task.assignees.length > 0 && (
          <ClearButton
            label="Clear assignees"
            onClick={() => void actions.update(task, { assigneeIds: [] })}
          />
        )}
        {context.myTasks && !context.across && !task.parentId && <SectionField task={task} />}
      </Field>
      <Field label="Due date">
        <DueDateField
          className="-ml-1.5 h-8"
          task={task}
          taskRef={ref}
          placeholder="No due date"
          showIcon
          onChange={(dates) => void actions.update(task, dates)}
        />
        {task.dueDate && !task.completed && <ReminderBell task={task} taskRef={ref} />}
        {(task.dueDate ?? task.startDate) && (
          <ClearButton label="Clear due date" onClick={() => void actions.update(task, NO_DATES)} />
        )}
      </Field>
      <Field label="Dependencies">
        <DependenciesField task={task} />
      </Field>
      <Field label="Labels">
        <LabelPicker
          projectKey={task.projectKey}
          className="-ml-1.5 min-h-8 flex-wrap px-1.5 py-1 text-left"
          wrap
          picked={task.labels}
          taskRef={ref}
          placeholder={<span>No labels</span>}
          showAdd
          onChange={(labelIds) => void actions.update(task, { labelIds })}
        />
      </Field>
      <Field label="Priority">
        <PriorityPicker
          className="-ml-1.5 h-8"
          priority={task.priority}
          taskRef={ref}
          showName
          onChange={(priority) => void actions.update(task, { priority })}
        />
      </Field>
      {showsSprint && (
        <Field label="Sprint">
          <SprintPicker task={task} taskRef={ref} sprints={sprints} />
        </Field>
      )}
      <Field label="Estimate">
        <EstimatePicker
          className="-ml-1.5 h-8"
          estimate={task.estimate}
          taskRef={ref}
          placeholder="No estimate"
          onChange={(estimate) => void actions.update(task, { estimate })}
        />
      </Field>
    </div>
  );
}
