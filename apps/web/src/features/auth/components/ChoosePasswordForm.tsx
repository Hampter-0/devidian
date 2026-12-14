import { resetPasswordSchema } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { chooseFirstPassword } from "../session.api.js";

export function ChoosePasswordForm({ onDone }: { onDone: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = resetPasswordSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailed(false);
    setPending(true);
    try {
      await chooseFirstPassword(parsed.data);
      onDone();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        autoFocus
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
      {failed && <Alert>Could not save your password. Try again.</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Save password
      </Button>
    </form>
  );
}
