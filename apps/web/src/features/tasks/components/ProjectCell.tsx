import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";
import { LabelChip } from "./LabelChip.js";
import { ProjectChip } from "./ProjectChip.js";
import { ProjectPicker } from "./ProjectPicker.js";

function Shown({ task }: { task: Task }) {
  const { projectOf } = useTaskListContext();
  const project = projectOf(task);
  if (!project) {
    return <Plus className="size-4 text-text-muted opacity-0 group-hover/cell:opacity-100" />;
  }
  return <LabelChip label={{ id: project.key, name: project.name, color: project.color }} />;
}

// A subtask is in its task's project, so only tasks get the picker.
export function ProjectCell({ task }: { task: Task }) {
  const { projectOf } = useTaskListContext();
  const project = projectOf(task);
  if (task.parentId) {
    return (
      <div className="flex min-w-0 items-center px-1.5">
        {project && <ProjectChip project={project} />}
      </div>
    );
  }
  return (
    <ProjectPicker task={task}>
      <button
        type="button"
        aria-label={`Project of ${task.title}`}
        className="group/cell flex h-full w-full min-w-0 cursor-pointer items-center rounded px-1.5 hover:bg-border/40"
      >
        <Shown task={task} />
      </button>
    </ProjectPicker>
  );
}
