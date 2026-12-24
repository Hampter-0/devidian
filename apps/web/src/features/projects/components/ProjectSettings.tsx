import type { Member, Project, Team } from "@devidian/shared";
import type { ReactNode } from "react";
import { ArchiveProjectButton } from "./ArchiveProjectButton.js";
import { DeleteProjectDialog } from "./DeleteProjectDialog.js";
import { SaveTemplateDialog } from "../templates/SaveTemplateDialog.js";
import { ProjectAccessForm } from "./ProjectAccessForm.js";
import { ProjectDetailsForm } from "./ProjectDetailsForm.js";

interface ProjectSettingsProps {
  project: Project;
  teams: Team[];
  members: Member[];
  canDelete: boolean;
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 border-b border-border pb-8 last:border-0">
      <div>
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

export function ProjectSettings({ project, teams, members, canDelete }: ProjectSettingsProps) {
  return (
    <div className="max-w-xl space-y-8 px-6 md:px-10">
      <Section title="Details" description={`The key ${project.key} can't be changed.`}>
        <ProjectDetailsForm project={project} />
      </Section>
      <Section title="Access" description="Who can see this project.">
        <ProjectAccessForm project={project} teams={teams} members={members} />
      </Section>
      <Section title="Template" description="Start other projects with what this one has.">
        <SaveTemplateDialog project={project} />
      </Section>
      <Section
        title="Archive or delete"
        description="Archived projects leave the sidebar but keep everything."
      >
        <div className="flex flex-wrap gap-2">
          <ArchiveProjectButton project={project} />
          {canDelete && <DeleteProjectDialog project={project} />}
        </div>
      </Section>
    </div>
  );
}
