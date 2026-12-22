import { Link } from "@tanstack/react-router";
import type { ProjectInfo } from "../task-list-context.js";
import { ProjectSquare } from "./ProjectSquare.js";

// A project the task is in; it leads to the project's list.
export function ProjectChip({ project }: { project: ProjectInfo }) {
  return (
    <Link
      to="/projects/$key/list"
      params={{ key: project.key }}
      className="flex h-5 max-w-full min-w-0 items-center gap-1.5 text-xs text-text-muted hover:text-text"
    >
      <ProjectSquare color={project.color} />
      <span className="truncate">{project.name}</span>
    </Link>
  );
}
