import { forgotPasswordSchema, type Workspace } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { FormField } from "../../../components/ui/FormField.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { requestPasswordReset } from "../session.api.js";

function BackToSignIn() {
  return (
    <Link
      to="/login"
      className="block text-center text-sm text-obsidian-300 hover:text-obsidian-100"
    >
      Back to sign in
    </Link>
  );
}

export function ForgotPasswordPage({ workspace }: { workspace: Workspace }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sentTo, setSentTo] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailed(false);
    setPending(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSentTo(parsed.data.email);
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  if (sentTo) {
    return (
      <CenteredPage title="Check your email" logoUrl={workspace.logoUrl}>
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            If an account exists for <span className="text-text">{sentTo}</span>, we sent a link to
            reset your password. It expires in an hour.
          </p>
          <BackToSignIn />
        </div>
      </CenteredPage>
    );
  }

  return (
    <CenteredPage
      title="Reset your password"
      description="Enter your email and we'll send you a reset link."
      logoUrl={workspace.logoUrl}
    >
      <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email}
        />
        {failed && <Alert>Could not send the email. Try again.</Alert>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          Send reset link
        </Button>
        <BackToSignIn />
      </form>
    </CenteredPage>
  );
}
