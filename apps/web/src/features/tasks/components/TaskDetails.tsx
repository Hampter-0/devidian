import { taskRef, type Task } from "@devidian/shared";
import { useEffect, useState } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { AttachmentsSection } from "../files/AttachmentsSection.js";
import { TaskFileDialogs } from "../files/TaskFileDialogs.js";
import { TaskFilesContext, useOpenTaskFiles } from "../files/use-task-files.js";
import { useFileDrop } from "../../../components/ui/files/use-file-drop.js";
import { useStories } from "../use-stories.js";
import { useTaskShortcuts } from "../use-task-shortcuts.js";
import type { TaskActions } from "../use-task-list.js";
import { DescriptionField } from "./DescriptionField.js";
import { ParentLink } from "./ParentLink.js";
import { PrivacyBar } from "./PrivacyBar.js";
import { MergeBar } from "./MergeBar.js";
import { PanelHeader } from "./PanelHeader.js";
import { PanelProjects } from "./PanelProjects.js";
import { CommentForm } from "./CommentForm.js";
import { TaskActivity } from "./TaskActivity.js";
import { StickyLink } from "./StickyLink.js";
import { SubtaskList } from "./SubtaskList.js";
import { TaskCode } from "./TaskCode.js";
import { TaskFields } from "./TaskFields.js";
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
  const files = useOpenTaskFiles(task, stories, context.userId);
  const drop = useFileDrop(files.add);
  const ref = taskRef(task.projectKey, task.number);
  function addSubtask() {
    setAddingSubtask(true);
  }
  useCloseOnEscape(onClose);
  useTaskShortcuts(task, context, addSubtask);

  return (
    <TaskFilesContext.Provider value={files}>
      <aside
        {...drop.handlers}
        aria-label={`${ref} details`}
        data-print
        data-details={task.id}
        className={cn(
          "flex w-full flex-col border-border bg-panel",
          !page && "fixed inset-y-0 right-0 z-40 max-w-xl border-l shadow-2xl shadow-black/40",
          page && "relative mx-auto min-h-0 max-w-4xl flex-1 md:border-x",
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
            <div data-part="title" className="space-y-2">
              <ParentLink task={task} />
              <StickyLink key={task.id} taskId={task.id} />
              <TaskTitleInput
                key={task.id}
                title={task.title}
                completed={task.completed}
                onRename={(title) => void actions.update(task, { title })}
                className="-ml-1.5 text-xl font-semibold"
              />
            </div>
            <TaskFields task={task} actions={actions} />
            <PanelProjects task={task} />
            <DescriptionField
              key={task.id}
              description={task.description}
              version={task.updatedAt}
              people={stories.people}
              onSave={(description) => void actions.update(task, { description })}
            />
            {!task.parentId && (
              <SubtaskList parent={task} adding={addingSubtask} onAddingChange={setAddingSubtask} />
            )}
            <TaskCode key={task.id} task={task} />
            <AttachmentsSection />
            <TaskActivity task={task} stories={stories} />
          </div>
          <div
            data-comment-bar
            data-part="comment"
            className="sticky bottom-0 z-20 -mx-5 flex shrink-0 bg-panel px-5 pt-1 pb-3 print:hidden"
          >
            <CommentForm
              key={task.id}
              shrinks
              people={stories.people}
              onSave={(comment) => stories.add(comment)}
            />
          </div>
        </div>
        {drop.over && (
          <div className="pointer-events-none absolute inset-2 z-50 flex items-center justify-center rounded-xl border-2 border-dashed border-obsidian-500 bg-obsidian-900/60 text-sm font-medium">
            Drop files to attach them to this task
          </div>
        )}
        <TaskFileDialogs />
      </aside>
    </TaskFilesContext.Provider>
  );
}
