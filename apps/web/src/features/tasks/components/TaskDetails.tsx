import { taskRef, type Task } from "@devidian/shared";
import { Link, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskActions } from "../use-task-list.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { DescriptionField } from "./DescriptionField.js";
import { DueDateField } from "./DueDateField.js";
import { EstimatePicker } from "./EstimatePicker.js";
import { MarkCompleteButton } from "./MarkCompleteButton.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { LabelPicker } from "./LabelPicker.js";
import { PanelFields } from "../fields/PanelFields.js";
import { ParentLink } from "./ParentLink.js";
import { ProjectField } from "./ProjectField.js";
import { SectionField } from "./SectionField.js";
import { SubtaskList } from "./SubtaskList.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface TaskDetailsProps {
  task: Task;
  actions: TaskActions;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-28 shrink-0 text-sm text-text-muted">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-1">{children}</div>
    </div>
  );
}

// Escape closes the panel, unless it is cancelling an edit or closing a menu.
function useCloseOnEscape(onClose: () => void) {
  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      const target = event.target as Element;
      if (event.key === "Escape" && !target.closest("input, textarea, [role=menu]")) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);
}

export function TaskDetails({ task, actions, onClose }: TaskDetailsProps) {
  const { peopleFor, urlOf } = useTaskListContext();
  const ref = taskRef(task.projectKey, task.number);
  useCloseOnEscape(onClose);

  return (
    <aside
      aria-label={`${ref} details`}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-lg flex-col overflow-y-auto border-l border-border bg-panel shadow-2xl shadow-black/40"
    >
      <div className="flex items-center gap-2 border-b border-border px-5 py-3">
        <MarkCompleteButton completed={task.completed} onToggle={() => void actions.toggle(task)} />
        <span className="ml-auto text-xs text-text-muted tabular-nums">{ref}</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Copy task link"
          onClick={() => void navigator.clipboard.writeText(urlOf(task))}
        >
          <Link />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close details" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="space-y-6 px-5 py-5">
        <div className="space-y-2">
          <ParentLink task={task} />
          <TaskTitleInput
            key={task.title}
            title={task.title}
            completed={task.completed}
            onRename={(title) => void actions.update(task, { title })}
            className="text-xl font-semibold"
          />
        </div>
        <div className="space-y-3">
          <Field label="Assignees">
            <AssigneePicker
              assignees={task.assignees}
              people={peopleFor(task.projectKey)}
              taskRef={ref}
              showName
              onChange={(assigneeIds) => void actions.update(task, { assigneeIds })}
            />
          </Field>
          <Field label="Due date">
            <DueDateField
              className="h-8"
              dueDate={task.dueDate}
              completed={task.completed}
              taskRef={ref}
              placeholder="No due date"
              onChange={(dueDate) => void actions.update(task, { dueDate })}
            />
            {task.dueDate && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear due date"
                className="size-7"
                onClick={() => void actions.update(task, { dueDate: null })}
              >
                <X />
              </Button>
            )}
          </Field>
          <Field label="Labels">
            <LabelPicker
              projectKey={task.projectKey}
              className="min-h-8 flex-wrap py-1 text-left"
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
              className="h-8"
              priority={task.priority}
              taskRef={ref}
              showName
              onChange={(priority) => void actions.update(task, { priority })}
            />
          </Field>
          <Field label="Estimate">
            <EstimatePicker
              className="h-8"
              estimate={task.estimate}
              taskRef={ref}
              placeholder="No estimate"
              onChange={(estimate) => void actions.update(task, { estimate })}
            />
          </Field>
          {!task.parentId && <SectionField task={task} />}
          <ProjectField task={task} />
          <PanelFields task={task} />
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Description</h3>
          <DescriptionField
            key={task.id}
            description={task.description}
            onSave={(description) => void actions.update(task, { description })}
          />
        </div>
        {!task.parentId && <SubtaskList parent={task} />}
      </div>
    </aside>
  );
}
