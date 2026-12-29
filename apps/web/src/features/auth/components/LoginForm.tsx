import { signInSchema } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { signIn } from "../session.api.js";

interface LoginFormProps {
  onSignedIn: () => void;
  onTwoFactor: (methods: ("totp" | "otp")[]) => Promise<void>;
}

function errorText(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "Incorrect email or password.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Too many attempts. Wait a minute and try again.";
  }
  return "Could not sign in. Try again.";
}

export function LoginForm({ onSignedIn, onTwoFactor }: LoginFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signInSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      const twoFactorMethods = await signIn(parsed.data);
      if (twoFactorMethods) {
        await onTwoFactor(twoFactorMethods);
        return;
      }
      onSignedIn();
    } catch (caught) {
      setFailure(errorText(caught));
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="username webauthn"
        autoFocus
        error={errors.email}
      />
      <div className="space-y-2">
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          error={errors.password}
        />
        <Link
          to="/forgot-password"
          className="block text-right text-sm text-obsidian-300 hover:text-obsidian-100"
        >
          Forgot password?
        </Link>
      </div>
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Sign in
      </Button>
    </form>
  );
}
