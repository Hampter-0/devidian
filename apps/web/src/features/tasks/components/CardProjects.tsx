import type { Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { ProjectChip } from "./ProjectChip.js";

// A card's projects on a line of their own, so they don't read as labels.
export function CardProjects({ task }: { task: Task }) {
  const { columns, projectsOf } = useTaskListContext();
  const projects = projectsOf(task);
  if (projects.length === 0 || !columns.includes("projects")) {
    return null;
  }
  return (
    <div className="relative z-10 mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {projects.map((project) => (
        <ProjectChip key={project.key} project={project} />
      ))}
    </div>
  );
}
