import { taskRef, type Task } from "@devidian/shared";
import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { NO_DATES } from "../dates/date-changes.js";
import { useTaskListContext } from "../task-list-context.js";
import { useStories } from "../use-stories.js";
import { useTaskShortcuts } from "../use-task-shortcuts.js";
import type { TaskActions } from "../use-task-list.js";
import { AssigneePicker } from "./AssigneePicker.js";
import { DescriptionField } from "./DescriptionField.js";
import { DueDateField } from "./DueDateField.js";
import { EstimatePicker } from "./EstimatePicker.js";
import { ReminderBell } from "./ReminderBell.js";
import { PriorityPicker } from "./PriorityPicker.js";
import { LabelPicker } from "./LabelPicker.js";
import { ParentLink } from "./ParentLink.js";
import { PrivacyBar } from "./PrivacyBar.js";
import { MergeBar } from "./MergeBar.js";
import { PanelHeader } from "./PanelHeader.js";
import { PanelProjects } from "./PanelProjects.js";
import { DependenciesField } from "./DependenciesField.js";
import { CommentForm } from "./CommentForm.js";
import { TaskActivity } from "./TaskActivity.js";
import { SectionField } from "./SectionField.js";
import { SubtaskList } from "./SubtaskList.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface TaskDetailsProps {
  task: Task;
  actions: TaskActions;
  onClose: () => void;
  // On a page of its own instead of beside the view.
  page?: boolean;
}

// Scrolled further than this the name is out of view, and the header shows it instead.
const TITLE_HEIGHT = 56;

function ClearButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} className="size-7" onClick={onClick}>
      <X />
    </Button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <span className="w-28 shrink-0 py-1.5 text-sm text-text-muted">{label}</span>
      <div className="flex min-h-8 min-w-0 flex-1 items-center gap-1">{children}</div>
    </div>
  );
}

// Escape closes the panel, unless it is cancelling an edit or closing a menu.
function useCloseOnEscape(onClose: () => void) {
  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      const target = event.target as Element;
      if (
        event.key === "Escape" &&
        !target.closest("input, textarea, [contenteditable=true], [role=menu], [role=dialog]")
      ) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);
}

export function TaskDetails({ task, actions, onClose, page = false }: TaskDetailsProps) {
  const context = useTaskListContext();
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const stories = useStories(task, actions.reload);
  const ref = taskRef(task.projectKey, task.number);
  function addSubtask() {
    setAddingSubtask(true);
  }
  useCloseOnEscape(onClose);
  useTaskShortcuts(task, context, addSubtask);

  return (
    <aside
      aria-label={`${ref} details`}
      data-print
      className={cn(
        "flex w-full flex-col border-border bg-panel",
        !page && "fixed inset-y-0 right-0 z-40 max-w-xl border-l shadow-2xl shadow-black/40",
        page && "mx-auto min-h-0 max-w-4xl flex-1 md:border-x",
      )}
    >
      <PanelHeader
        task={task}
        page={page}
        showsTitle={scrolled}
        onAddSubtask={addSubtask}
        onClose={onClose}
      />
      <MergeBar task={task} />
      <PrivacyBar task={task} />
      <div
        className="group/details flex min-h-0 flex-1 scroll-pb-36 flex-col has-[[data-comment-bar]:focus-within]:scroll-pb-0 overflow-y-auto px-5 pt-5"
        onScroll={(event) => {
          setScrolled(event.currentTarget.scrollTop > TITLE_HEIGHT);
        }}
      >
        <div className="flex-1 space-y-6 pb-4">
          <div className="space-y-2">
            <ParentLink task={task} />
            <TaskTitleInput
              key={task.title}
              title={task.title}
              completed={task.completed}
              onRename={(title) => void actions.update(task, { title })}
              className="-ml-1.5 text-xl font-semibold"
            />
          </div>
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
              {context.myTasks && !task.parentId && <SectionField task={task} />}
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
                <ClearButton
                  label="Clear due date"
                  onClick={() => void actions.update(task, NO_DATES)}
                />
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
          <PanelProjects task={task} />
          <DescriptionField
            key={task.id}
            description={task.description}
            people={stories.people}
            onSave={(description) => void actions.update(task, { description })}
          />
          {!task.parentId && (
            <SubtaskList parent={task} adding={addingSubtask} onAddingChange={setAddingSubtask} />
          )}
          <TaskActivity task={task} stories={stories} />
        </div>
        <div
          data-comment-bar
          className="sticky bottom-0 z-20 -mx-5 flex shrink-0 bg-panel px-5 pt-1 pb-3 print:hidden"
        >
          <CommentForm
            key={task.id}
            shrinks
            people={stories.people}
            onSave={(text) => stories.add(text)}
          />
        </div>
      </div>
    </aside>
  );
}
