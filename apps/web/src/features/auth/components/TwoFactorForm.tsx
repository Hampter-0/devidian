import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { codeValue } from "../../../lib/form.js";
import { verifyTwoFactor, type TwoFactorMethod } from "../two-factor.api.js";
import { TwoFactorOptions } from "./TwoFactorOptions.js";

interface TwoFactorFormProps {
  methods: ("totp" | "otp")[];
  onSignedIn: () => void;
  onRestart: () => void;
}

const fields: Record<TwoFactorMethod, { label: string; hint: string }> = {
  totp: { label: "Code from your authenticator app", hint: "Open the app and enter the 6 digits." },
  otp: {
    label: "Code from your email",
    hint: "We emailed you a 6-digit code. It expires in 5 minutes.",
  },
  backup: { label: "Backup code", hint: "Each backup code works once." },
};

type Failure = { field: string } | { alert: string } | { expired: true };

function failureFor(error: unknown): Failure {
  if (!(error instanceof ApiError)) {
    return { alert: "Could not check the code. Try again." };
  }
  if (
    error.code === "INVALID_TWO_FACTOR_COOKIE" ||
    error.code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE"
  ) {
    return { expired: true };
  }
  if (error.status === 429) {
    return { alert: "Too many wrong codes. Wait a few minutes and try again." };
  }
  if (error.status === 401) {
    return { field: "That code isn't right." };
  }
  return { alert: "Could not check the code. Try again." };
}

function fieldError(failure: Failure | undefined) {
  if (failure && "field" in failure) {
    return failure.field;
  }
  return undefined;
}

function alertText(failure: Failure | undefined) {
  if (failure && "alert" in failure) {
    return failure.alert;
  }
  return undefined;
}

function inputModeFor(method: TwoFactorMethod) {
  if (method === "backup") {
    return "text";
  }
  return "numeric";
}

function firstMethod(methods: TwoFactorFormProps["methods"]): TwoFactorMethod {
  if (methods.includes("totp")) {
    return "totp";
  }
  return "otp";
}

export function TwoFactorForm({ methods, onSignedIn, onRestart }: TwoFactorFormProps) {
  const [method, setMethod] = useState(firstMethod(methods));
  const [failure, setFailure] = useState<Failure>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = codeValue(event.currentTarget, "code");
    const trustDevice = new FormData(event.currentTarget).get("trustDevice") === "on";
    if (!code) {
      setFailure({ field: "Enter the code." });
      return;
    }
    setFailure(undefined);
    setPending(true);
    try {
      await verifyTwoFactor(method, code, trustDevice);
      onSignedIn();
    } catch (error) {
      setFailure(failureFor(error));
      setPending(false);
    }
  }

  function switchTo(next: TwoFactorMethod) {
    setFailure(undefined);
    setMethod(next);
  }

  if (failure && "expired" in failure) {
    return (
      <div className="space-y-5">
        <Alert>This sign-in has expired. Sign in again to get a new code.</Alert>
        <Button size="lg" className="w-full" onClick={onRestart}>
          Back to sign in
        </Button>
      </div>
    );
  }

  // The form is keyed by method so the code field starts empty; the options keep their state.
  return (
    <div className="space-y-5">
      <form
        key={method}
        className="space-y-5"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <FormField
          name="code"
          autoComplete="one-time-code"
          inputMode={inputModeFor(method)}
          autoFocus
          {...fields[method]}
          error={fieldError(failure)}
        />
        <Checkbox name="trustDevice" label="Trust this device for 30 days" />
        {alertText(failure) && <Alert>{alertText(failure)}</Alert>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          Verify
        </Button>
      </form>
      <TwoFactorOptions
        method={method}
        hasAuthenticator={methods.includes("totp")}
        onSwitch={switchTo}
        onRestart={onRestart}
      />
    </div>
  );
}
