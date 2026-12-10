import { setupCodeSchema } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { verifySetupCode } from "../setup.api.js";

interface SetupCodeStepProps {
  onVerified: (code: string) => void;
}

function errorText(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "That setup code is not valid. Check the server logs and try again.";
  }
  return "Could not reach the server. Try again.";
}

export function SetupCodeStep({ onVerified }: SetupCodeStepProps) {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = setupCodeSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError("Enter the setup code.");
      return;
    }

    setPending(true);
    setError(undefined);
    try {
      await verifySetupCode(parsed.data.code);
      onVerified(parsed.data.code);
    } catch (caught) {
      setError(errorText(caught));
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Setup code"
        name="code"
        autoComplete="off"
        autoFocus
        spellCheck={false}
        placeholder="XXXX-XXXX-XXXX"
        className="font-mono tracking-wider uppercase"
        hint="Printed in the server logs, e.g. docker compose logs devidian."
      />
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Continue
      </Button>
    </form>
  );
}
