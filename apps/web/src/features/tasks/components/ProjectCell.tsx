import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTaskListContext, type ProjectInfo } from "../task-list-context.js";
import { ProjectChip } from "./ProjectChip.js";
import { ProjectSearchPopover } from "./ProjectSearchPopover.js";
import { ProjectSquare } from "./ProjectSquare.js";
import { RemovableProject } from "./RemovableProject.js";

function Shown({ projects }: { projects: ProjectInfo[] }) {
  const [first, ...rest] = projects;
  if (!first) {
    return <Plus className="size-4 text-text-muted opacity-0 group-hover/cell:opacity-100" />;
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs">
      <ProjectSquare color={first.color} />
      <span className="truncate">{first.name}</span>
      {rest.length > 0 && <span className="shrink-0 text-text-muted">+{rest.length}</span>}
    </span>
  );
}

// Turns into a text field in the cell itself. A subtask is in its task's projects.
export function ProjectCell({ task }: { task: Task }) {
  const { projectsOf, actions } = useTaskListContext();
  const [editing, setEditing] = useState(false);
  const projects = projectsOf(task);
  if (task.parentId) {
    return (
      <div className="flex h-full min-w-0 items-center px-1.5">
        {projects[0] && <ProjectChip project={projects[0]} />}
      </div>
    );
  }
  if (!editing) {
    return (
      <button
        type="button"
        aria-label={`Projects of ${task.title}`}
        onClick={() => {
          setEditing(true);
        }}
        className="group/cell flex h-full w-full min-w-0 cursor-pointer items-center rounded px-1.5 hover:bg-border/40"
      >
        <Shown projects={projects} />
      </button>
    );
  }
  return (
    <div className="relative h-full">
      <ProjectSearchPopover
        task={task}
        className="absolute top-0 left-0 z-20 w-72 max-w-[80vw] min-w-full"
        before={projects.map((project) => (
          <RemovableProject
            key={project.key}
            project={project}
            onRemove={() => void actions.removeFromProject(task, project.key)}
          />
        ))}
        onDone={() => {
          setEditing(false);
        }}
      />
    </div>
  );
}
