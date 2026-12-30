import { useRouteContext } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { CopyField } from "../../../components/ui/CopyField.js";
import { FormField } from "../../../components/ui/FormField.js";
import { QrCode } from "../../../components/ui/QrCode.js";
import { ApiError } from "../../../lib/api.js";
import { codeValue } from "../../../lib/form.js";
import { confirmAuthenticator } from "../two-factor.api.js";

interface AuthenticatorScanStepProps {
  totpURI: string;
  onConfirmed: () => void;
}

function errorFor(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "That code isn't right. Check the time on your phone and try the newest code.";
  }
  return "Could not check the code. Try again.";
}

// What the authenticator app lists the code under.
function withIssuer(uri: string, name: string) {
  const issuer = encodeURIComponent(name.replaceAll(":", " "));
  return uri
    .replace(/(totp\/)[^?]*?(?=:|%3A)/i, (_, start: string) => start + issuer)
    .replace(/([?&]issuer=)[^&]*/, (_, start: string) => start + issuer);
}

export function AuthenticatorScanStep({ totpURI, onConfirmed }: AuthenticatorScanStepProps) {
  const { workspace } = useRouteContext({ from: "__root__" });
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const secret = new URL(totpURI).searchParams.get("secret") ?? "";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = codeValue(event.currentTarget, "code");
    if (!code) {
      setError("Enter the code from the app.");
      return;
    }
    setPending(true);
    try {
      await confirmAuthenticator(code);
      onConfirmed();
    } catch (caught) {
      setError(errorFor(caught));
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <p className="text-sm text-text-muted">
        Scan this with an authenticator app such as 1Password, Google Authenticator or Authy.
      </p>
      <div className="flex justify-center">
        <QrCode
          value={withIssuer(totpURI, workspace.name)}
          label="QR code for your authenticator app"
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm text-text-muted">Can't scan it? Enter this key instead:</p>
        <CopyField value={secret} label="Setup key" />
      </div>
      <FormField
        label="Code from the app"
        name="code"
        autoComplete="one-time-code"
        inputMode="numeric"
        error={error}
      />
      <Button type="submit" disabled={pending}>
        Turn on
      </Button>
    </form>
  );
}
