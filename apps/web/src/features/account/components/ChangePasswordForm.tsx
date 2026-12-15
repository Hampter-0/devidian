import { changePasswordSchema } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, type FieldErrors } from "../../../lib/form.js";
import { changePassword } from "../password.api.js";

type Status = "idle" | "pending" | "saved" | "failed";

function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    currentPassword: data.get("currentPassword"),
    password: data.get("password"),
    confirmPassword: data.get("confirmPassword"),
    signOutOthers: data.get("signOutOthers") === "on",
  };
}

function isWrongPassword(error: unknown) {
  return error instanceof ApiError && error.status === 400;
}

export function ChangePasswordForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = changePasswordSchema.safeParse(readForm(form));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setStatus("pending");
    try {
      await changePassword(parsed.data);
      form.reset();
      setStatus("saved");
    } catch (error) {
      if (isWrongPassword(error)) {
        setErrors({ currentPassword: "That's not your current password." });
        setStatus("idle");
        return;
      }
      setStatus("failed");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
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
      <Checkbox name="signOutOthers" label="Sign out on your other devices" />
      {status === "failed" && <Alert>Could not change your password. Try again.</Alert>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={status === "pending"}>
          Change password
        </Button>
        {status === "saved" && <p className="text-sm text-text-muted">Password changed</p>}
      </div>
    </form>
  );
}
