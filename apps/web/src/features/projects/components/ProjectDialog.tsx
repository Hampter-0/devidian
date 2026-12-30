import type { Member, Team } from "@devidian/shared";
import { Dialog } from "../../../components/ui/Dialog.js";
import { SaveTemplateDialog } from "../templates/SaveTemplateDialog.js";
import type { AskedProject } from "../use-project-menu.js";
import { DeleteProjectDialog } from "./DeleteProjectDialog.js";
import { DuplicateProjectDialog } from "./DuplicateProjectDialog.js";
import { ProjectDetailsForm } from "./ProjectDetailsForm.js";

interface ProjectDialogProps {
  asked: AskedProject;
  teams: Team[];
  // Everyone except yourself.
  people: Member[];
  onClose: () => void;
}

// What the menu of a project asked for.
export function ProjectDialog({ asked, teams, people, onClose }: ProjectDialogProps) {
  const { kind, project } = asked;
  const controls = { open: true, onOpenChange: onClose };
  switch (kind) {
    case "details":
      return (
        <Dialog {...controls} title="Name and colour">
          <ProjectDetailsForm project={project} onSaved={onClose} />
        </Dialog>
      );
    case "duplicate":
      return (
        <DuplicateProjectDialog
          project={project}
          teams={teams}
          people={people}
          controls={controls}
        />
      );
    case "template":
      return <SaveTemplateDialog project={project} controls={controls} />;
    case "delete":
      return <DeleteProjectDialog project={project} controls={controls} />;
  }
}
