import { updateProjectSchema, type Project } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { showToast } from "../../../components/ui/toasts.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { updateProject } from "../projects.api.js";
import { ColorPicker } from "./ColorPicker.js";

interface ProjectDetailsFormProps {
  project: Project;
  onSaved?: () => void;
}

export function ProjectDetailsForm({ project, onSaved }: ProjectDetailsFormProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateProjectSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setStatus("pending");
    try {
      await updateProject(project.key, parsed.data);
      await router.invalidate();
      setStatus("idle");
      showToast("Project saved");
      onSaved?.();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField label="Project name" name="name" defaultValue={project.name} error={errors.name} />
      <ColorPicker defaultValue={project.color} />
      {status === "failed" && <Alert>Could not save the project. Try again.</Alert>}
      <Button type="submit" disabled={status === "pending"}>
        Save
      </Button>
    </form>
  );
}
