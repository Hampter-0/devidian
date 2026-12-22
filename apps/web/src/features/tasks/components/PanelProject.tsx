import type { Task } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { PanelFields } from "../fields/PanelFields.js";
import { useTaskListContext } from "../task-list-context.js";
import { ProjectSectionMenu } from "./ProjectSectionMenu.js";
import { ProjectSquare } from "./ProjectSquare.js";

interface PanelProjectProps {
  task: Task;
  project: Task["projects"][number];
}

function toggleLabel(open: boolean, name: string) {
  if (open) {
    return `Hide fields of ${name}`;
  }
  return `Show fields of ${name}`;
}

// A project of the task: its section there and, underneath, the project's custom fields.
export function PanelProject({ task, project }: PanelProjectProps) {
  const { actions } = useTaskListContext();
  const [open, setOpen] = useState(true);
  return (
    <li>
      <div className="group/project flex h-9 items-center gap-1.5 rounded-md hover:bg-panel-raised/60">
        <button
          type="button"
          aria-expanded={open}
          aria-label={toggleLabel(open, project.name)}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted hover:text-text [&_svg]:size-4"
        >
          {open && <ChevronDown />}
          {!open && <ChevronRight />}
        </button>
        <ProjectSquare color={project.color} />
        <Link
          to="/projects/$key/list"
          params={{ key: project.key }}
          className="min-w-0 truncate text-sm hover:underline"
        >
          {project.name}
        </Link>
        {!task.parentId && (
          <>
            <ProjectSectionMenu task={task} project={project} />
            <button
              type="button"
              aria-label={`Remove from ${project.name}`}
              onClick={() => void actions.removeFromProject(task, project.key)}
              className="mr-1 ml-auto flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted group-hover/project:opacity-100 hover:bg-border/70 hover:text-text focus-visible:opacity-100 md:opacity-0"
            >
              <X className="size-4" />
            </button>
          </>
        )}
      </div>
      {open && (
        <div className="space-y-2 py-1 pl-7.5">
          <PanelFields task={task} projectKey={project.key} />
        </div>
      )}
    </li>
  );
}
