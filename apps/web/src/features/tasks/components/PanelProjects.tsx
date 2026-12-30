import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { PanelFields } from "../fields/PanelFields.js";
import { useTaskListContext } from "../task-list-context.js";
import { PanelProject } from "./PanelProject.js";
import { ProjectSearchPopover } from "./ProjectSearchPopover.js";

// The projects a task is in. A task without one shows the fields of its own list instead.
export function PanelProjects({ task }: { task: Task }) {
  const { dialogs, findTask } = useTaskListContext();
  const { projects } = findTask(task.parentId ?? "") ?? task;
  const adding = dialogs.isOpen("add-project", task);
  return (
    <section data-part="projects" aria-label="Projects" className="space-y-1">
      <div className="flex h-8 items-center gap-2">
        <h3 className="text-sm font-medium">Projects</h3>
        {projects.length > 0 && (
          <span className="text-xs text-text-muted tabular-nums">{projects.length}</span>
        )}
        {!task.parentId && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Add to a project"
            title="Add to a project"
            className="size-7"
            onClick={() => {
              dialogs.show("add-project", task);
            }}
          >
            <Plus />
          </Button>
        )}
      </div>
      {adding && <ProjectSearchPopover task={task} onDone={dialogs.close} />}
      <ul>
        {projects.map((project) => (
          <PanelProject key={project.key} task={task} project={project} />
        ))}
      </ul>
      {projects.length === 0 && <PanelFields task={task} projectKey={task.projectKey} />}
    </section>
  );
}
