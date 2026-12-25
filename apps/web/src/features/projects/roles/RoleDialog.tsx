import { PROJECT_COLORS, saveProjectRoleSchema, type ProjectRole } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { ColorPicker } from "../components/ColorPicker.js";
import { saveRole } from "./roles.api.js";

interface RoleDialogProps {
  // The role to change; a new one without it.
  role?: ProjectRole;
  onClose: () => void;
}

function titleOf(role: ProjectRole | undefined) {
  if (role) {
    return "Edit role";
  }
  return "New role";
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "There is already a role with this name.";
  }
  return "Could not save the role. Try again.";
}

export function RoleDialog({ role, onClose }: RoleDialogProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = saveProjectRoleSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending(true);
    setFailure(undefined);
    try {
      await saveRole(parsed.data, role);
      await router.invalidate();
      onClose();
    } catch (error) {
      setFailure(failureMessage(error));
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose} title={titleOf(role)}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Role name"
          name="name"
          defaultValue={role?.name}
          placeholder="Scrum master"
          autoFocus
          error={errors.name}
        />
        <ColorPicker defaultValue={role?.color ?? PROJECT_COLORS[0]} />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save role
        </Button>
      </form>
    </Dialog>
  );
}
