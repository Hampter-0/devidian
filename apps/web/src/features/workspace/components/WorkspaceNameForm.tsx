import { updateWorkspaceSchema } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { renameWorkspace } from "../workspace.api.js";

export function WorkspaceNameForm({ name }: { name: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateWorkspaceSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setStatus("saving");
    try {
      await renameWorkspace(parsed.data);
      await router.invalidate();
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Workspace name"
        name="name"
        defaultValue={name}
        placeholder="Company"
        hint="Shown in the sidebar, on the sign-in page and in the browser tab."
        error={errors.name}
      />
      {status === "failed" && <Alert>Could not save the name. Try again.</Alert>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={status === "saving"}>
          Save
        </Button>
        {status === "saved" && <span className="text-sm text-success">Saved</span>}
      </div>
    </form>
  );
}
