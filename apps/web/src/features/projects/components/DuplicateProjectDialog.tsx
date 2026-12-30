import {
  duplicateProjectSchema,
  TEMPLATE_PARTS,
  type Member,
  type Project,
  type Team,
  type TemplatePart,
} from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { DateField } from "../../../components/ui/DateField.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import {
  useDialogControls,
  type DialogControls,
} from "../../../components/ui/use-dialog-controls.js";
import { formValues } from "../../../lib/form.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { duplicateProject } from "../projects.api.js";
import { chosenParts, TemplatePartsField } from "../templates/TemplatePartsField.js";
import { useNewProject } from "../use-new-project.js";
import { ColorPicker } from "./ColorPicker.js";
import { ProjectAccessFields } from "./ProjectAccessFields.js";
import { ProjectNameFields } from "./ProjectNameFields.js";

interface DuplicateProjectDialogProps {
  project: Project;
  teams: Team[];
  // Everyone except yourself; you are always added.
  people: Member[];
  controls?: DialogControls;
}

const NAME_MAX = 80;

export function DuplicateProjectDialog(props: DuplicateProjectDialogProps) {
  const { project, teams, people, controls } = props;
  const { open, onOpenChange } = useDialogControls(controls);
  const [parts, setParts] = useState<TemplatePart[]>([...TEMPLATE_PARTS]);
  // Without one the dates stay the same.
  const [startDate, setStartDate] = useState<string>();
  const { errors, failed, pending, submit, reset } = useNewProject();
  const withDates = chosenParts(parts).includes("dates");

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    setParts([...TEMPLATE_PARTS]);
    setStartDate(undefined);
    reset();
  }

  function handleDates(choice: string) {
    if (choice === "keep") {
      setStartDate(undefined);
      return;
    }
    setStartDate(todayIsoDate());
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget, ["teamIds", "memberIds"]);
    const input = { ...values, parts: chosenParts(parts), ...(withDates && { startDate }) };
    await submit(
      duplicateProjectSchema.safeParse(input),
      (parsed) => duplicateProject(project.key, parsed),
      () => {
        handleOpenChange(false);
      },
    );
  }

  let dates = "keep";
  if (startDate) {
    dates = "move";
  }
  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Duplicate project"
      description="Makes a new project with a copy of what this one has now."
      trigger={!controls && <Button variant="secondary">Duplicate project</Button>}
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <ProjectNameFields
          defaultName={`${project.name.slice(0, NAME_MAX - 5)} copy`}
          errors={errors}
        />
        <TemplatePartsField
          datesHint="The same ones, or moved to a new start date"
          parts={parts}
          onChange={setParts}
        />
        {withDates && (
          <Select
            label="Dates in the copy"
            value={dates}
            options={[
              { value: "keep", label: "Keep them the same" },
              { value: "move", label: "Move them to a new start date" },
            ]}
            onChange={(event) => {
              handleDates(event.target.value);
            }}
          />
        )}
        {withDates && startDate && (
          <DateField label="Start date" value={startDate} onChange={setStartDate} />
        )}
        <ColorPicker defaultValue={project.color} />
        <ProjectAccessFields
          teams={teams}
          people={people}
          teamIds={project.teamIds}
          memberIds={project.memberIds}
        />
        {failed && <Alert>Could not duplicate the project. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Duplicate project
        </Button>
      </form>
    </Dialog>
  );
}
