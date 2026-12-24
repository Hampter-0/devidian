import { createProjectSchema, type Member, type Team } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { formValues } from "../../../lib/form.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { createProject } from "../projects.api.js";
import { TemplateFields, variableValues } from "../templates/TemplateFields.js";
import { useTemplates } from "../templates/use-templates.js";
import { useNewProject } from "../use-new-project.js";
import { ColorPicker } from "./ColorPicker.js";
import { ProjectAccessFields } from "./ProjectAccessFields.js";
import { ProjectNameFields } from "./ProjectNameFields.js";

interface NewProjectDialogProps {
  teams: Team[];
  // Everyone except yourself; you are always added.
  people: Member[];
  // The template to start with.
  templateId?: string;
  // When something else than its own button opens it.
  controls?: { open: boolean; onOpenChange: (open: boolean) => void };
}

export function NewProjectDialog(props: NewProjectDialogProps) {
  const { teams, people, templateId = "", controls } = props;
  const [ownOpen, setOwnOpen] = useState(false);
  const { open, onOpenChange } = controls ?? { open: ownOpen, onOpenChange: setOwnOpen };
  const templates = useTemplates(open);
  const [chosen, setChosen] = useState(templateId);
  const template = templates.find(({ id }) => id === chosen);
  const [startDate, setStartDate] = useState(todayIsoDate);
  const { errors, failed, pending, submit, reset } = useNewProject();

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    setChosen(templateId);
    setStartDate(todayIsoDate());
    reset();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget, ["teamIds", "memberIds"]);
    const use = template && {
      id: template.id,
      startDate,
      values: variableValues(event.currentTarget),
    };
    const parsed = createProjectSchema.safeParse({ ...values, template: use });
    await submit(parsed, createProject, () => {
      handleOpenChange(false);
    });
  }

  const trigger = !controls && (
    <Button variant="ghost" size="icon" aria-label="New project" className="size-6">
      <Plus />
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} title="New project" trigger={trigger}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <ProjectNameFields errors={errors} />
        <TemplateFields
          templates={templates}
          template={template}
          startDate={startDate}
          onTemplate={setChosen}
          onStartDate={setStartDate}
        />
        <ColorPicker key={template?.id} defaultValue={template?.color} />
        <ProjectAccessFields teams={teams} people={people} />
        {failed && <Alert>Could not create the project. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Create project
        </Button>
      </form>
    </Dialog>
  );
}
