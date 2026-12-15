import { changeEmailSchema } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { requestEmailChange } from "../password.api.js";

function errorsFor(error: unknown): FieldErrors | undefined {
  if (!(error instanceof ApiError)) {
    return undefined;
  }
  if (error.status === 403) {
    return { password: "That's not your password." };
  }
  if (error.status === 400) {
    return { newEmail: "That's already your email." };
  }
  return undefined;
}

export function ChangeEmailForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sentTo, setSentTo] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = changeEmailSchema.safeParse(formValues(form));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setFailed(false);
    setSentTo(undefined);
    setPending(true);
    try {
      await requestEmailChange(parsed.data);
      form.reset();
      setSentTo(parsed.data.newEmail);
    } catch (error) {
      const known = errorsFor(error);
      setErrors(known ?? {});
      setFailed(!known);
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="New email"
        name="newEmail"
        type="email"
        autoComplete="email"
        error={errors.newEmail}
      />
      <FormField
        label="Your password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={errors.password}
      />
      {sentTo && (
        <Alert tone="success">
          Check {sentTo} for a confirmation link. Your email changes once you click it.
        </Alert>
      )}
      {failed && <Alert>Could not change your email. Try again.</Alert>}
      <Button type="submit" disabled={pending}>
        Change email
      </Button>
    </form>
  );
}
