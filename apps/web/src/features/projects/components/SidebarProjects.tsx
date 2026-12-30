import type { Member, Project, SessionUser, Team } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Archive, Pin } from "lucide-react";
import { useState } from "react";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { useProjectMenu, type AskedProject } from "../use-project-menu.js";
import { ProjectDialog } from "./ProjectDialog.js";
import { NewProjectDialog } from "./NewProjectDialog.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";

interface SidebarProjectsProps {
  user: SessionUser;
  projects: Project[];
  teams: Team[];
  people: Member[];
  onNavigate?: () => void;
}

function pinnedFirst(projects: Project[]) {
  return [...projects.filter((p) => p.pinned), ...projects.filter((p) => !p.pinned)];
}

export function SidebarProjects(props: SidebarProjectsProps) {
  const { user, projects, teams, people, onNavigate } = props;
  const [asked, setAsked] = useState<AskedProject>();
  const menuOf = useProjectMenu(user, { ask: setAsked, onNavigate });
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <div className="flex items-center justify-between pl-2">
        <p className="text-xs font-medium text-text-muted">Projects</p>
        <NewProjectDialog teams={teams} people={people} />
      </div>
      {projects.length === 0 && <p className="px-2 text-sm text-text-muted/60">No projects yet</p>}
      <nav aria-label="Projects" className="flex flex-col gap-0.5 overflow-y-auto">
        {pinnedFirst(projects).map((project) => (
          <ContextMenu key={project.id} groups={menuOf(project)}>
            <Link
              to="/projects/$key"
              params={{ key: project.key }}
              onClick={onNavigate}
              className="flex h-8 items-center gap-2.5 rounded-lg px-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-text data-[status=active]:bg-white/8 data-[status=active]:text-text"
            >
              <ProjectIcon project={project} />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
              {project.pinned && <Pin aria-label="Pinned" className="size-3 shrink-0" />}
            </Link>
          </ContextMenu>
        ))}
      </nav>
      <Link
        to="/projects/archived"
        onClick={onNavigate}
        className="flex h-7 items-center gap-2 rounded-lg px-2 text-xs text-text-muted/70 transition-colors hover:text-text data-[status=active]:text-text"
      >
        <Archive className="size-3.5" />
        Archived projects
      </Link>
      {asked && (
        <ProjectDialog
          key={`${asked.kind}:${asked.project.id}`}
          asked={asked}
          teams={teams}
          people={people}
          onClose={() => {
            setAsked(undefined);
          }}
        />
      )}
    </div>
  );
}
