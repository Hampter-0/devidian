import { resetPasswordSchema } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { setPassword } from "../password.api.js";

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) {
    return "For your safety, sign out and in again, then set your password.";
  }
  return "Could not set your password. Try again.";
}

export function SetPasswordForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      await setPassword(parsed.data);
      await router.invalidate();
    } catch (error) {
      setFailure(failureMessage(error));
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <p className="text-sm text-text-muted">
        You sign in with GitHub. Add a password to also sign in with your email.
      </p>
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        error={errors.password}
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" disabled={pending}>
        Set password
      </Button>
    </form>
  );
}
