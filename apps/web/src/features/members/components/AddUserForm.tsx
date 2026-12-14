import { addUserSchema, type AddedUser, type SessionUser, type Team } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { addUser } from "../members.api.js";
import { roleOptions } from "../role-options.js";
import { TeamPicker } from "./TeamPicker.js";

interface AddUserFormProps {
  actor: SessionUser;
  teams: Team[];
  onAdded: (added: AddedUser) => void;
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "There is already an account with this email.";
  }
  return "Could not add the user. Try again.";
}

export function AddUserForm({ actor, teams, onAdded }: AddUserFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = addUserSchema.safeParse(formValues(event.currentTarget, ["teamIds"]));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      onAdded(await addUser(parsed.data));
    } catch (error) {
      setFailure(failureMessage(error));
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField label="Name" name="name" autoComplete="off" autoFocus error={errors.name} />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="off"
        placeholder="name@company.com"
        error={errors.email}
      />
      <Select label="Role" name="role" options={roleOptions(actor)} defaultValue="member" />
      <TeamPicker teams={teams} />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>
        Add user
      </Button>
    </form>
  );
}
