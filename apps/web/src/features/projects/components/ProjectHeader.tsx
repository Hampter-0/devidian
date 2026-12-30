import type { Project } from "@devidian/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { Visitors } from "../../../components/ui/Visitors.js";
import { useFollowAssistant } from "../use-follow-assistant.js";
import { PinButton } from "./PinButton.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";

export function ProjectHeader({ project }: { project: Project }) {
  useFollowAssistant(project.key);
  return (
    <header className="flex items-center justify-between gap-4 px-6 pt-8 pb-6 md:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <ProjectIcon project={project} size="lg" />
        <h1 className="truncate text-2xl font-semibold tracking-tight">{project.name}</h1>
        <Badge>{project.key}</Badge>
        {project.archived && <Badge>Archived</Badge>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <Visitors place={`project:${project.key}`} />
        <PinButton project={project} />
      </div>
    </header>
  );
}
