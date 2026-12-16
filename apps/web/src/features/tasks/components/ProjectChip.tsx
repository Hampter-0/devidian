import { Link } from "@tanstack/react-router";
import type { ProjectInfo } from "../task-list-context.js";
import { LabelChip } from "./LabelChip.js";

// The project a task comes from, in the same shape as a label; it leads to the project's list.
export function ProjectChip({ project }: { project: ProjectInfo }) {
  return (
    <Link
      to="/projects/$key/list"
      params={{ key: project.key }}
      className="min-w-0 shrink-0 rounded-md hover:brightness-125"
    >
      <LabelChip label={{ id: project.key, name: project.name, color: project.color }} />
    </Link>
  );
}
