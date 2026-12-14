import { createInviteSchema, type CreatedInvite, type SessionUser } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { createInvite } from "../members.api.js";

interface InviteFormProps {
  actor: SessionUser;
  onCreated: (invite: CreatedInvite) => void;
}

function roleOptions(actor: SessionUser) {
  const options = [{ value: "member", label: "Member" }];
  if (actor.role === "owner") {
    options.push({ value: "admin", label: "Admin" });
  }
  return options;
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "This person is already a member.";
  }
  return "Could not create the invite. Try again.";
}

export function InviteForm({ actor, onCreated }: InviteFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createInviteSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      onCreated(await createInvite(parsed.data));
    } catch (error) {
      setFailure(failureMessage(error));
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Email"
        name="email"
        type="email"
        placeholder="name@company.com"
        hint="Leave empty to get a link you can share yourself."
        error={errors.email}
        autoFocus
      />
      <Select label="Role" name="role" options={roleOptions(actor)} defaultValue="member" />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>
        Create invite
      </Button>
    </form>
  );
}
