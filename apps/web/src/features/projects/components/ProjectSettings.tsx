import type { Member, Project, ProjectPerson, ProjectRole, Team } from "@devidian/shared";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { download } from "../../../lib/download.js";
import { ImportTasksDialog } from "../task-file/ImportTasksDialog.js";
import { taskFileUrl } from "../task-file/task-file.api.js";
import { ArchiveProjectButton } from "./ArchiveProjectButton.js";
import { ProjectRolesForm } from "../roles/ProjectRolesForm.js";
import { SaveTemplateDialog } from "../templates/SaveTemplateDialog.js";
import { DeleteProjectDialog } from "./DeleteProjectDialog.js";
import { DuplicateProjectDialog } from "./DuplicateProjectDialog.js";
import { ProjectAccessForm } from "./ProjectAccessForm.js";
import { ProjectDetailsForm } from "./ProjectDetailsForm.js";

interface ProjectSettingsProps {
  project: Project;
  teams: Team[];
  members: Member[];
  // What people can do in a project, and who has which.
  roles: ProjectRole[];
  people: ProjectPerson[];
  userId: string;
  canDelete: boolean;
  code: ReactNode;
  webhooks: ReactNode;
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

export function ProjectSettings(props: ProjectSettingsProps) {
  const { project, teams, members, roles, people, userId, canDelete, code, webhooks } = props;
  const others = members.filter(({ id }) => id !== userId);
  return (
    <div className="max-w-xl space-y-8 px-6 md:px-10">
      <Section title="Details" description={`The key ${project.key} can't be changed.`}>
        <ProjectDetailsForm project={project} />
      </Section>
      <Section title="Access" description="Who can see this project.">
        <ProjectAccessForm project={project} teams={teams} members={members} />
      </Section>
      <Section
        title="Roles"
        description="Who does what here. It doesn't change what anyone may do."
      >
        <ProjectRolesForm projectKey={project.key} roles={roles} people={people} />
      </Section>
      <Section
        title="Code"
        description={`Branches and pull requests that name a task, such as ${project.key}-42, show up on it.`}
      >
        {code}
      </Section>
      <Section
        title="Webhooks"
        description="Tell a chat or another program what happens in this project."
      >
        {webhooks}
      </Section>
      <Section title="Copy" description="Start other projects with what this one has.">
        <div className="flex flex-wrap gap-2">
          <DuplicateProjectDialog project={project} teams={teams} people={others} />
          <SaveTemplateDialog project={project} />
        </div>
      </Section>
      <Section
        title="Import and export"
        description="Tasks with their sections, labels and subtasks, as a JSON file."
      >
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              download(taskFileUrl(project.key));
            }}
          >
            Export tasks
          </Button>
          <ImportTasksDialog project={project} />
        </div>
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
