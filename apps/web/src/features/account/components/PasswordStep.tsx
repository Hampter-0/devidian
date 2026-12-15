import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button, type ButtonVariant } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { formValues } from "../../../lib/form.js";

interface PasswordStepProps {
  submitLabel: string;
  variant?: ButtonVariant;
  onSubmit: (password: string) => Promise<void>;
}

function isWrongPassword(error: unknown) {
  return error instanceof ApiError && error.code === "INVALID_PASSWORD";
}

// Asks for your password again before a security change.
export function PasswordStep({ submitLabel, variant, onSubmit }: PasswordStepProps) {
  const [error, setError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { password } = formValues(event.currentTarget);
    if (typeof password !== "string" || !password) {
      setError("Enter your password.");
      return;
    }
    setError(undefined);
    setFailed(false);
    setPending(true);
    try {
      await onSubmit(password);
    } catch (caught) {
      if (isWrongPassword(caught)) {
        setError("That's not your password.");
      } else {
        setFailed(true);
      }
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Your password"
        name="password"
        type="password"
        autoComplete="current-password"
        autoFocus
        error={error}
      />
      {failed && <Alert>Something went wrong. Try again.</Alert>}
      <Button type="submit" variant={variant} disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
