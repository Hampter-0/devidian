import { updateTemplateSchema, type ProjectTemplate } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { TemplateDetailsFields } from "./TemplateDetailsFields.js";
import { updateTemplate } from "./templates.api.js";

interface EditTemplateDialogProps {
  template: ProjectTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditTemplateDialog({ template, open, onOpenChange }: EditTemplateDialogProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    setErrors({});
    setFailed(false);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    const parsed = updateTemplateSchema.safeParse({ ...values, shared: values.shared === "on" });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending(true);
    try {
      await updateTemplate(template.id, parsed.data);
      await router.invalidate();
      handleOpenChange(false);
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Edit template"
      description="To change what is in it, save a project over it from the settings of that project."
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <TemplateDetailsFields defaults={template} errors={errors} />
        {failed && <Alert>Could not save the template. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
