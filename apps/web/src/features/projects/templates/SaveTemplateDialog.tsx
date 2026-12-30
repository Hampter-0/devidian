import {
  createTemplateSchema,
  TEMPLATE_PARTS,
  type Project,
  type ProjectTemplate,
  type TemplatePart,
} from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { showToast } from "../../../components/ui/toasts.js";
import {
  useDialogControls,
  type DialogControls,
} from "../../../components/ui/use-dialog-controls.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { TemplateDetailsFields } from "./TemplateDetailsFields.js";
import { chosenParts, TemplatePartsField } from "./TemplatePartsField.js";
import { createTemplate, refreshTemplate } from "./templates.api.js";
import { useTemplates } from "./use-templates.js";

const NEW = "new";

interface SaveTemplateDialogProps {
  project: Project;
  controls?: DialogControls;
}

// Saves a project as a new template, or over one that is there already.
export function SaveTemplateDialog({ project, controls }: SaveTemplateDialogProps) {
  const { open, onOpenChange } = useDialogControls(controls);
  const templates = useTemplates(open).filter(({ canManage }) => canManage);
  const [target, setTarget] = useState(NEW);
  const [parts, setParts] = useState<TemplatePart[]>([...TEMPLATE_PARTS]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    setTarget(NEW);
    setParts([...TEMPLATE_PARTS]);
    setErrors({});
    setFailed(false);
  }

  function handleTarget(id: string) {
    setTarget(id);
    const known: ProjectTemplate | undefined = templates.find((template) => template.id === id);
    setParts(known?.parts ?? [...TEMPLATE_PARTS]);
    setErrors({});
  }

  async function save(work: Promise<void>) {
    setPending(true);
    setFailed(false);
    try {
      await work;
      handleOpenChange(false);
      showToast("Template saved");
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const source = { projectKey: project.key, parts: chosenParts(parts) };
    if (source.parts.length === 0) {
      setErrors({ parts: "Pick at least one part." });
      return;
    }
    if (target !== NEW) {
      void save(refreshTemplate(target, source));
      return;
    }
    const values = formValues(event.currentTarget);
    const input = { ...values, ...source, shared: values.shared === "on" };
    const parsed = createTemplateSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    void save(createTemplate(parsed.data));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Save as template"
      description="Copies what the project has now. Later changes to the project don't change the template."
      trigger={!controls && <Button variant="secondary">Save as template</Button>}
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {templates.length > 0 && (
          <Select
            label="Save to"
            value={target}
            options={[
              { value: NEW, label: "A new template" },
              ...templates.map(({ id, name }) => ({ value: id, label: `Replace “${name}”` })),
            ]}
            onChange={(event) => {
              handleTarget(event.target.value);
            }}
          />
        )}
        {target === NEW && (
          <TemplateDetailsFields defaults={{ name: project.name }} errors={errors} />
        )}
        <TemplatePartsField
          datesHint="Counted from the start date of the new project"
          parts={parts}
          onChange={setParts}
        />
        <p className="text-sm text-text-muted">
          Write {"{{project}}"}, {"{{key}}"} or {"{{startdate}}"} in tasks and notes to have it
          filled in. Any other name, such as {"{{client}}"}, is asked for in a new project.
        </p>
        {errors.parts && <Alert>{errors.parts}</Alert>}
        {failed && <Alert>Could not save the template. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save template
        </Button>
      </form>
    </Dialog>
  );
}
