import type { Project } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ArchiveProjectButton } from "./ArchiveProjectButton.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";

export function ArchivedProjectsList({ projects }: { projects: Project[] }) {
  return (
    <ul
      aria-label="Archived projects"
      className="mx-6 divide-y divide-border rounded-xl border border-border md:mx-10"
    >
      {projects.map((project) => (
        <li key={project.id} className="flex items-center gap-3 px-4 py-3">
          <ProjectIcon project={project} />
          <Link
            to="/projects/$key/settings"
            params={{ key: project.key }}
            className="min-w-0 flex-1 truncate text-sm hover:underline"
          >
            {project.name}
          </Link>
          <ArchiveProjectButton project={project} />
        </li>
      ))}
    </ul>
  );
}
