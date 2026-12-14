import { acceptInviteSchema, type InvitePreview } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { signIn } from "../../auth/session.api.js";
import { acceptInvite } from "../members.api.js";

interface JoinFormProps {
  token: string;
  invite: InvitePreview;
  onJoined: () => void;
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
    return error.message;
  }
  return "Could not create your account. Try again.";
}

// A disabled field isn't part of the form data, so the invited email is added back here.
function withInvitedEmail(values: Record<string, unknown>, invite: InvitePreview) {
  if (!invite.email) {
    return values;
  }
  return { ...values, email: invite.email };
}

export function JoinForm({ token, invite, onJoined }: JoinFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = acceptInviteSchema.safeParse(
      withInvitedEmail(formValues(event.currentTarget), invite),
    );
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      await acceptInvite(token, parsed.data);
      await signIn({ email: parsed.data.email, password: parsed.data.password });
      onJoined();
    } catch (error) {
      setFailure(failureMessage(error));
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField label="Your name" name="name" autoComplete="name" autoFocus error={errors.name} />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={invite.email ?? ""}
        disabled={invite.email !== null}
        error={errors.email}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        error={errors.password}
      />
      <FormField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Join workspace
      </Button>
    </form>
  );
}
